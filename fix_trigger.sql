-- Execute this script in your Supabase SQL Editor to fix the synchronization

-- 1. Update the Handle New User Trigger to correctly map 'student'
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    extracted_role public.user_role;
    extracted_name text;
BEGIN
    -- Extract the role from user metadata, properly matching the 'student' and 'provider' enum
    IF new.raw_user_meta_data->>'role' = 'provider' THEN
        extracted_role := 'provider'::public.user_role;
    ELSE
        extracted_role := 'student'::public.user_role;
    END IF;

    -- Extract full_name from user metadata, defaulting to 'User'
    extracted_name := COALESCE(new.raw_user_meta_data->>'full_name', 'Student');

    -- Insert the new profile
    INSERT INTO public.profiles (id, role, full_name)
    VALUES (new.id, extracted_role, extracted_name);
    
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Retroactively fix any broken users!
-- Find any users in auth.users that don't have a profile yet and manually insert them
INSERT INTO public.profiles (id, role, full_name)
SELECT 
    id, 
    COALESCE((raw_user_meta_data->>'role')::public.user_role, 'student'::public.user_role),
    COALESCE(raw_user_meta_data->>'full_name', 'Recovered Profile')
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles);
