-- Reference Seed Data for Roles & Legal Categories
-- Safe to re-run (ON CONFLICT DO NOTHING)

INSERT INTO roles (name, description, permissions_json) VALUES
    ('visitor', 'Public visitor with read-only access to published laws and search', '{"search": true, "read_published": true}'::jsonb),
    ('user', 'Registered user with dashboard, bookmarks, search history, and AI assistant', '{"search": true, "bookmarks": true, "history": true, "assistant": true}'::jsonb),
    ('researcher', 'Academic or legal researcher with extended retrieval and export capabilities', '{"search": true, "bookmarks": true, "history": true, "assistant": true, "research_export": true}'::jsonb),
    ('admin', 'Administrator managing document ingestion, OCR review, verification, and court cases', '{"manage_documents": true, "verify_documents": true, "manage_cases": true, "view_audit_logs": true}'::jsonb),
    ('super_admin', 'Super administrator with full system configuration and role assignment permissions', '{"all": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

INSERT INTO categories (slug, name_en, name_am, description_en, description_am, icon) VALUES
    ('constitutional-law', 'Constitutional Law', 'ሕገ መንግሥታዊ ሕግ', 'FDRE Constitution, constitutional interpretation, and fundamental rights.', 'የኢ.ፌ.ዲ.ሪ ሕገ መንግሥት፣ የሕገ መንግሥት ትርጓሜ እና መሠረታዊ መብቶች።', 'landmark'),
    ('civil-and-family-law', 'Civil & Family Law', 'የፍትሐ ብሔርና የቤተሰብ ሕግ', 'Civil Code provisions, family relations, marriage, filiation, and succession.', 'የፍትሐ ብሔር ሕግ ድንጋጌዎች፣ የቤተሰብ ግንኙነት፣ ጋብቻ እና ውርስ።', 'users'),
    ('commercial-and-investment', 'Commercial & Investment Law', 'የንግድና የኢንቨስትመንት ሕግ', 'Commercial Code, investment proclamations, banking, and business registration.', 'የንግድ ሕግ፣ የኢንቨስትመንት አዋጆች፣ ባንክና የንግድ ምዝገባ።', 'briefcase'),
    ('criminal-law', 'Criminal Law', 'የወንጀል ሕግ', 'Criminal Code, anti-corruption, cybercrime, and criminal procedure.', 'የወንጀል ሕግ፣ ፀረ-ሙስና፣ የሳይበር ወንጀል እና የወንጀል ሥነ-ሥርዓት።', 'shield'),
    ('labor-and-employment', 'Labor & Employment Law', 'የአሠሪና ሠራተኛ ሕግ', 'Labor Proclamation, workplace safety, collective bargaining, and civil service.', 'የአሠሪና ሠራተኛ አዋጅ፣ የሥራ ቦታ ደህንነት እና የመንግሥት ሠራተኞች ሕግ።', 'hard-hat'),
    ('tax-and-customs', 'Tax & Customs Law', 'የግብርና ጉምሩክ ሕግ', 'Federal Income Tax, VAT, excise tax proclamations, and customs directives.', 'የፌዴራል የገቢ ግብር፣ የተጨማሪ እሴት ታክስ እና የጉምሩክ መመሪያዎች።', 'receipt'),
    ('administrative-and-regulatory', 'Administrative & Regulatory', 'አስተዳደራዊና የቁጥጥር ሕግ', 'Federal Administrative Procedure, Council of Ministers regulations, and agency directives.', 'የፌዴራል አስተዳደር ሥነ-ሥርዓት፣ የሚኒስትሮች ምክር ቤት ደንቦች እና መመሪያዎች።', 'file-text'),
    ('judiciary-and-procedure', 'Judiciary & Court Decisions', 'የፍርድ ቤቶችና የሥነ-ሥርዓት ሕግ', 'Federal Courts Proclamation, cassation decisions, and civil/criminal procedure.', 'የፌዴራል ፍርድ ቤቶች አዋጅ፣ የሰበር ችሎት ውሳኔዎች እና የፍርድ ሥነ-ሥርዓት።', 'scale')
ON CONFLICT (slug) DO NOTHING;
