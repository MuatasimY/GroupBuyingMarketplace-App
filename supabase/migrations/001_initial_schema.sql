-- Create Enum Types
CREATE TYPE user_role AS ENUM ('provider', 'customer');
CREATE TYPE slot_status AS ENUM ('available', 'booked', 'cancelled');

-- Create Profiles Table
-- The primary key references the Supabase built-in auth.users table
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role user_role NOT NULL,
    full_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create Services Table
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    standard_price NUMERIC(10, 2) NOT NULL,
    duration_minutes INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create Booking Slots Table
CREATE TABLE booking_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    discount_price NUMERIC(10, 2) NOT NULL,
    status slot_status NOT NULL DEFAULT 'available',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- basic data validation
    CONSTRAINT valid_times CHECK (start_time < end_time),
    CONSTRAINT positive_discount CHECK (discount_price >= 0)
);

-- Create Appointments Table
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slot_id UUID NOT NULL REFERENCES booking_slots(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for querying performance
CREATE INDEX idx_services_provider_id ON services(provider_id);
CREATE INDEX idx_booking_slots_provider_id ON booking_slots(provider_id);
CREATE INDEX idx_booking_slots_service_id ON booking_slots(service_id);
CREATE INDEX idx_booking_slots_status ON booking_slots(status);
CREATE INDEX idx_appointments_slot_id ON appointments(slot_id);
CREATE INDEX idx_appointments_customer_id ON appointments(customer_id);

-- Enable Row Level Security (RLS) on all 4 tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------------------------
-- RLS POLICIES
-- -------------------------------------------------------------

-- Profiles Policies
CREATE POLICY "Anyone can read profiles" ON profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- Services Policies
CREATE POLICY "Anyone can read services" ON services
    FOR SELECT USING (true);

CREATE POLICY "Providers can insert their own services" ON services
    FOR INSERT WITH CHECK (auth.uid() = provider_id);

CREATE POLICY "Providers can update their own services" ON services
    FOR UPDATE USING (auth.uid() = provider_id);

CREATE POLICY "Providers can delete their own services" ON services
    FOR DELETE USING (auth.uid() = provider_id);

-- Booking Slots Policies
CREATE POLICY "Anyone can read available slots" ON booking_slots
    FOR SELECT USING (true);

CREATE POLICY "Providers can insert their own slots" ON booking_slots
    FOR INSERT WITH CHECK (auth.uid() = provider_id);

CREATE POLICY "Providers can update their own slots" ON booking_slots
    FOR UPDATE USING (auth.uid() = provider_id);

CREATE POLICY "Providers can delete their own slots" ON booking_slots
    FOR DELETE USING (auth.uid() = provider_id);

-- Appointments Policies
CREATE POLICY "Customers can insert an appointment" ON appointments
    FOR INSERT WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers and Providers can read their own appointments" ON appointments
    FOR SELECT USING (
        auth.uid() = customer_id OR 
        auth.uid() IN (SELECT provider_id FROM booking_slots WHERE id = slot_id)
    );
