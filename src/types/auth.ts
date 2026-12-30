export type AppUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tier?: 'free' | 'pro';
  profileImageUrl?: string | null;
};

export type RegisterRequest = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};
