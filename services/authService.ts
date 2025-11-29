/// <reference types="vite/client" />
import { supabase } from './supabase';

export interface SignUpData {
    email: string;
    password: string;
    name: string;
    phone: string;
    vehicleNumber: string;
}

export interface UserProfile {
    user_id: string;
    name: string;
    phone: string;
    vehicle_number: string;
    registered_at: string;
}

export interface AuthUser {
    id: string;
    email: string;
    role: 'admin' | 'customer';
    profile?: UserProfile;
}

// Helper for 30s timeout
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 30000): Promise<T> => {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error('Connection timed out. Please check your internet.')), timeoutMs)
        )
    ]);
};

/**
 * Sign up a new user with email and password
 */
export async function signUp(data: SignUpData): Promise<{ user: AuthUser | null; error: any }> {
    try {
        const signUpPromise = async (): Promise<AuthUser> => {
            // 1. Create auth user
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: data.email,
                password: data.password,
            });

            if (authError) throw authError;
            if (!authData.user) throw new Error('User creation failed');

            // 2. Create profile
            const { error: profileError } = await supabase.from('profiles').insert([{
                user_id: authData.user.id,
                name: data.name,
                phone: data.phone,
                vehicle_number: data.vehicleNumber,
                registered_at: new Date().toISOString()
            }]);

            if (profileError) throw profileError;

            // 3. Get user role (should be 'customer' by default from trigger)
            const { data: roleData } = await supabase
                .from('user_roles')
                .select('role')
                .eq('user_id', authData.user.id)
                .single();

            return {
                id: authData.user.id,
                email: authData.user.email!,
                role: (roleData?.role as 'admin' | 'customer') || 'customer',
            };
        };

        const user = await withTimeout(signUpPromise(), 30000);
        return { user, error: null };
    } catch (error: any) {
        return { user: null, error };
    }
}

/**
 * Sign in with email and password
 */
export async function signIn(email: string, password: string): Promise<{ user: AuthUser | null; error: any }> {
    try {
        const signInPromise = async (): Promise<AuthUser> => {
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (authError) throw authError;
            if (!authData.user) throw new Error('Login failed');

            // Get user role and profile
            return await getUserWithRole(authData.user.id);
        };

        const user = await withTimeout(signInPromise(), 30000);
        return { user, error: null };
    } catch (error: any) {
        return { user: null, error };
    }
}
/**
 * Sign out current user
 */
export async function signOut(): Promise<{ error: any }> {
    const { error } = await supabase.auth.signOut();
    return { error };
}

/**
 * Get current authenticated user with role
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
    try {
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error) {
            console.error('Error getting current user:', error);
            return null;
        }

        if (!user) return null;

        return await getUserWithRole(user.id);
    } catch (error) {
        console.error('Error in getCurrentUser:', error);
        return null;
    }
}

/**
 * Get user with role and profile
 */
async function getUserWithRole(userId: string): Promise<AuthUser> {
    try {
        // Get role
        const { data: roleData, error: roleError } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', userId)
            .single();

        if (roleError) {
            console.error('Error fetching role from user_roles table:', roleError);
        }

        // Get profile
        const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (profileError) {
            console.error('Error fetching profile:', profileError);
        }

        // Get email from auth
        const { data: { user } } = await supabase.auth.getUser();

        return {
            id: userId,
            email: user?.email || '',
            role: (roleData?.role as 'admin' | 'customer') || 'customer',
            profile: profileData || undefined,
        };
    } catch (error) {
        console.error('Error in getUserWithRole:', error);
        // Return a default user object to prevent loading hang
        const { data: { user } } = await supabase.auth.getUser();
        return {
            id: userId,
            email: user?.email || '',
            role: 'customer',
            profile: undefined,
        };
    }
}

/**
 * Update user profile
 */
export async function updateUserProfile(userId: string, profile: Partial<UserProfile>): Promise<{ error: any }> {
    const { error } = await supabase
        .from('profiles')
        .update(profile)
        .eq('user_id', userId);

    return { error };
}

/**
 * Check if user has admin role
 */
export async function isAdmin(userId: string): Promise<boolean> {
    const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .single();

    return data?.role === 'admin';
}
