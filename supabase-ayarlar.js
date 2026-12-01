// Supabase bağlantı bilgileri.
// Supabase panelinde: Project Settings > API (veya "Connect" düğmesi).
//   url     -> Project URL           (https://xxxx.supabase.co)
//   anonKey -> anon / publishable key (herkese açık olması normaldir,
//              güvenliği kurulum.sql içindeki kurallar sağlar)
// DİKKAT: "service_role" / "secret" anahtarını ASLA buraya yazma.
window.supabaseAyarlari = {
  url: "",
  anonKey: ""
};
