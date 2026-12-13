-- =====================================================================
-- Malabar Barcode - the 17 users (run ONCE after schema.sql; safe to re-run)
-- Starting passwords: 5116 = 9677, every other user = their User ID.
-- Only hashes are stored. Users change their password after the first login.
-- New users are added by the administrator (5116) from the app.
-- =====================================================================
insert into app_users (employee_code, display_name, password_salt, password_hash, is_admin) values
  ('5116', 'HARI PRAKASH.S', 'bb08f085673c906fb391746291b49c2d', '3c9819807155dd545bde3805f04efc5d5830632d81c470dba4ca5b492be66f7c', true),
  ('3984', 'BABU.P', '888eab08d11dcc2aa8eed99495cdb38c', '2b5f5d5e920fca5698a0b1c92ed8d74ca910e66507ba2f8c04d8d60fd38a46ff', false),
  ('5165', 'HARI KUMAR.R', '236d718a1d2905e8d9ebc033f0857081', '7e72d9e7dce1eb95f8f382656aa44cae847ec8b3e5bed6f45e4f17b485aca2cd', false),
  ('3116', 'Manoj.L', '6dfab40c4c2cb7819718eb27c9438c7d', '879d60190e9ea5cab6aba502713dcc4cc69b565dc2c8879a329d4047794412e8', false),
  ('5341', 'Mahesh.T', '596964cd6ad1066591fd695be6d4d973', '7b490888099b4bbe48aeb013441d48ee115c2c7477f492383e755a6a3bb899f8', false),
  ('5120', 'DIJO JOSE.K', 'def0c51bf41b00a71fd6222b0a92d7fb', '84e5ef00fe5974e50e9004c3c7812db18a250ad6e9a5a563065c30da1f20be8a', false),
  ('5465', 'SANTHOSH KUMAR BEGARTI', 'ff80061e1823e1b1087d74bf82988023', '74c651edf44a280e061b1b82a873042287bb0f58f052cf6e95769edf03f83017', false),
  ('5498', 'AKASH.R', '18ee56075fbfc32c509d17007a396b75', 'a4a1caf1c75705df55d98eb3248ffa5a9d80013188882e85a55f7dd515f56021', false),
  ('5499', 'VIGNESHWARAN.R', '4e29b6e1f0245d5038c57ae492bf5c7c', 'bdb8e13d8fc2fcb975d0e216ea0618b90fccb86aeec25086c375d245548575fa', false),
  ('5500', 'THANGA ESAKKI.M', 'ce1887211ccd436a17d951709649cbad', '3cc4e5e273327c65aa63a6798563e651c814fc08b3e54f3060978b9963dff2ea', false),
  ('5624', 'MYTHILI.V', 'c7db6a6679dc6b0ace170f09f1015cab', '84206d229baaa7619afb35d5fa55f845133bf13c2f964ed1bce89e3c47d61938', false),
  ('5640', 'SRI RAM.K', '3830c712d5e1e36349d36ffeeabbbb26', '6139c7e447c2b6556bb179a87433b004bde3013c2b7c58164d7452ced2eb305d', false),
  ('5668', 'NIVETHA.N', '2ab573241f7ffe0c191cb237550d8139', '889d8d430ab4daf28bce2a942bae3b1bdd97422f6ef673bc2cddd71e1de8a78d', false),
  ('5677', 'MITHUN.A', '824ede9b289e69a70aecb6df99eac9c6', '8d29fb597dbf3dde04d8703c05b761fbe56feff3aec8ab8f2f8db18e6ebba6ac', false),
  ('5688', 'ABIRAMI.V', '1397aea24933aa53e8c38a106639d0cc', '9ba937dbe71686fa363d4c4b8cd722402a4fbf7d4597577b6f0e0c3509007ab2', false),
  ('5705', 'KABIL DEV.M', '19fa293b0eac29e67424f52de868d545', '83e60ada9db47f1df7cd6bb6e7e87d17c7f9e921515074bbcf8f510596b487c4', false),
  ('5760', 'KARUPPAIAH.T', '220ec1a4cf68e18fe36c2ccd36feabde', 'd5afd06a111b2fc7b94b706290fedf703f44a604592bcfea4190fbf5c570bc2e', false)
on conflict (employee_code) do nothing;

select employee_code, display_name, is_admin from app_users order by employee_code;
