-- Create Enum for Deal Status
CREATE TYPE deal_status AS ENUM ('forming', 'succeeded', 'failed');

-- Create Group Deals Table
CREATE TABLE group_deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slot_id UUID NOT NULL REFERENCES booking_slots(id) ON DELETE CASCADE,
    min_participants INTEGER NOT NULL DEFAULT 3,
    status deal_status NOT NULL DEFAULT 'forming',
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    CONSTRAINT valid_participants CHECK (min_participants > 0)
);

-- Create Deal Participants Table
CREATE TABLE deal_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES group_deals(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    payment_intent_id TEXT, -- For Stripe or other payment provider
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- A customer can only join a specific deal once
    CONSTRAINT unique_customer_per_deal UNIQUE(deal_id, customer_id)
);

-- Indexes
CREATE INDEX idx_group_deals_slot_id ON group_deals(slot_id);
CREATE INDEX idx_group_deals_status ON group_deals(status);
CREATE INDEX idx_deal_participants_deal_id ON deal_participants(deal_id);
CREATE INDEX idx_deal_participants_customer_id ON deal_participants(customer_id);

-- Enable RLS
ALTER TABLE group_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_participants ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------
-- RLS POLICIES
-- -------------------------------------------------------------

-- Group Deals Policies
CREATE POLICY "Anyone can read group deals" ON group_deals
    FOR SELECT USING (true);

-- Providers can insert deals for their own slots
CREATE POLICY "Providers can insert their own group deals" ON group_deals
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM booking_slots 
            WHERE id = slot_id AND provider_id = auth.uid()
        )
    );

CREATE POLICY "Providers can update their own group deals" ON group_deals
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM booking_slots 
            WHERE id = slot_id AND provider_id = auth.uid()
        )
    );

CREATE POLICY "Providers can delete their own group deals" ON group_deals
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM booking_slots 
            WHERE id = slot_id AND provider_id = auth.uid()
        )
    );

-- Deal Participants Policies
CREATE POLICY "Anyone can read deal participants" ON deal_participants
    FOR SELECT USING (true);

CREATE POLICY "Customers can insert themselves as participants" ON deal_participants
    FOR INSERT WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can update their own participation" ON deal_participants
    FOR UPDATE USING (auth.uid() = customer_id);

CREATE POLICY "Customers can delete their own participation" ON deal_participants
    FOR DELETE USING (auth.uid() = customer_id);

-- Optional: Create a database trigger or function to update deal_status 
-- when participants count reaches min_participants, or leave it to Edge Functions/Client checks.
-- We'll rely on an Edge Function or Application level logic to definitively mark success for now.
