-- Create the function to handle new auth user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    extracted_role user_role;
    extracted_name text;
BEGIN
    -- Extract the role from user metadata, defaulting to 'customer'
    IF new.raw_user_meta_data->>'role' = 'provider' THEN
        extracted_role := 'provider'::user_role;
    ELSE
        extracted_role := 'customer'::user_role;
    END IF;

    -- Extract full_name from user metadata, defaulting to 'User'
    extracted_name := COALESCE(new.raw_user_meta_data->>'full_name', 'User');

    -- Insert the new profile
    INSERT INTO public.profiles (id, role, full_name)
    VALUES (new.id, extracted_role, extracted_name);
    
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger on the auth.users table
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
