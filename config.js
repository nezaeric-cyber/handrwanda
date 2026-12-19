// HAND RWANDA – connection to Supabase (the free service that keeps accounts, orders and the stock book).
// Paste the two values from Supabase > Project Settings > API (see SETUP.md).
// The "anon public" key is made to be public: the rules in supabase-setup.sql protect the data.
// NEVER paste the "service_role" key here.
window.HR_CONFIG = {
  url: "",      // for example "https://abcdefgh.supabase.co"
  anonKey: ""   // the long "anon public" key
};
