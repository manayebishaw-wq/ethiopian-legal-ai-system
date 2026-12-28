// Sample Dataset
const lawsData = [
    { id: 1, title: 'የጋብቻ ህግ', titleEn: 'Marriage Law', titleTi: 'ሕጊ ምርዓው', titleOm: 'Seera Fuudhaa', number: 'ህግ ቁጥር 213/2000', category: 'የቤተሰብ ህግ', icon: '💍', 
      content: 'የጋብቻ ህግ የሚመለከተው የጋብቻ ውል፣ የባለትዳሮች መብቶች እና ግዴታዎች ነው። አንቀጽ 1: ጋብቻ በሁለት ሰዎች መካከል በፍቃድ የሚደረግ ህጋዊ ውል ነው። አንቀጽ 2: ሁለቱም ወገኖች እኩል መብቶች አሏቸው።' },
    { id: 2, title: 'የንግድ ህግ', titleEn: 'Commercial Law', titleTi: 'ሕጊ ንግዲ', titleOm: 'Seera Daldaalaa', number: 'ህግ ቁጥር 166/1960', category: 'የንግድ መብት', icon: '🏢',
      content: 'የንግድ ህግ ንግድን፣ የንግድ ድርጅቶችን እና የንግድ ስምምነቶችን የሚመለከት ህግ ነው። የንግድ ማህበራት መመስረት፣ አስተዳደር እና መፍረስን ይመለከታል።' },
    { id: 3, title: 'የወንጀል ህግ', titleEn: 'Criminal Law', titleTi: 'ሕጊ በደል', titleOm: 'Seera Yakka', number: 'ህግ ቁጥር 414/2004', category: 'የወንጀል መብት', icon: '⚖️',
      content: 'የወንጀል ህግ ወንጀሎችን፣ ቅጣቶችን እና የፍርድ ሂደቶችን የሚመለከት ህግ ነው። የተለያዩ የወንጀል ዓይነቶችን እና የእያንዳንዳቸውን ቅጣት ይገልጻል።' },
    { id: 4, title: 'የሥራ ህግ', titleEn: 'Labor Law', titleTi: 'ሕጊ ሰራሕተኛ', titleOm: 'Seera Hojjetaa', number: 'አዋጅ ቁጥር 1156/2019', category: 'የሥራ መብት', icon: '👷',
      content: 'የሥራ ህግ የሠራተኛ መብቶችን፣ ግዴታዎችን እና የስራ ሁኔታዎችን የሚመለከት ህግ ነው। የስራ ሰዓት፣ ደመወዝ፣ እረፍት እና ጡረታን ይመለከታል።' },
    { id: 5, title: 'የመሬት አስተዳደር ህግ', titleEn: 'Land Administration Law', titleTi: 'ሕጊ ምምሕዳር መሬት', titleOm: 'Seera Bulchiinsa Lafa', number: 'አዋጅ ቁጥር 456/2005', category: 'የንብረት መብት', icon: '🏡',
      content: 'የመሬት አስተዳደር ህግ የመሬት ይዞታን፣ አጠቃቀምን እና ማስተላለፍን የሚመለከት ህግ ነው। የመሬት መብቶች እና ግዴታዎችን ይገልጻል።' },
    { id: 6, title: 'የትራፊክ ደንብ', titleEn: 'Traffic Regulations', titleTi: 'ደንቢ መንገዲ', titleOm: 'Seera Tiraafikaa', number: 'አዋጅ ቁጥር 789/2011', category: 'የትራፊክ ህግ', icon: '🚗',
      content: 'የትራፊክ ደንብ የመንገድ ደህንነትን፣ የመንዳት ፈቃድን እና የተሽከርካሪ ምዝገባን የሚመለከት ደንብ ነው። የትራፊክ ደንቦችን መጣስ የሚያስከትለውን ቅጣት ይገልጻል።' },
    { id: 7, title: 'የሸማቾች ጥበቃ ህግ', titleEn: 'Consumer Protection Law', titleTi: 'ሕጊ ምክልኻል ተጠቃሚ', titleOm: 'Seera Eegumsa Fayyadamtootaa', number: 'አዋጅ ቁጥር 813/2013', category: 'የሸማቾች መብት', icon: '🛒',
      content: 'የሸማቾች ጥበቃ ህግ የሸማቾችን መብቶች፣ ደህንነት እና ፍትሃዊ ንግድን የሚመለከት ህግ ነው። ጥራት ያለው ምርት እና አገልግሎት የማግኘት መብትን ይጠብቃል።' }
];

const casesData = [
    { id: 1, title: 'የንብረት ክርክር', titleEn: 'Property Dispute', titleTi: 'ግጭት ንብረት', titleOm: 'Waldhabdee Qabeenya', caseNo: 'ጉዳይ #12345', date: 'ሐምሌ 15, 2016', status: 'በሂደት ላይ', statusEn: 'In Progress', icon: '🏠',
      details: 'ተከሳሹ በቤት ባለቤት እና በተከራይ መካከል የተፈጠረ ክርክርን የሚመለከት ሲሆን፣ ተከራይ የቤት ኪራይ መክፈልን አቁሞ ቤቱን ለቆ እንዲወጣ ተጠይቋል። ቤት ባለቤቱ ተከራዩ 6 ወር ኪራይ እንዳልከፈለ ያረጋገጠ ሲሆን ተከራዩ ደግሞ ቤቱ ለመኖሪያ የማይመች መሆኑን ይከራከራል።', court: 'የፌዴራል የመጀመሪያ ደረጃ ፍርድ ቤት', nextHearing: 'ሐምሌ 25, 2016 በ 9:00 ጥዋት' },
    { id: 2, title: 'የሥራ ውል መጣስ', titleEn: 'Employment Contract Breach', titleTi: 'ምብጣስ ውዕል ስራሕ', titleOm: 'Cabsuu Waliigaltee Hojii', caseNo: 'ጉዳይ #12346', date: 'ሰኔ 28, 2016', status: 'ተዘግቷል', statusEn: 'Closed', icon: '📋',
      details: 'ሠራተኛው ያለ ቅድመ ማስታወቂያ ከስራ መባረሩን የሚመለከት ጉዳይ። ፍርድ ቤቱ ለሠራተኛው ለ3 ወር ደመወዝ ማካካሻ እንዲከፈለው ወስኗል። ኩባንያው ውሳኔውን ተቀብሎ ማካካሻውን ከፍሏል።', court: 'የአዲስ አበባ የሥራ ፍርድ ቤት', verdict: 'ለከሳሽ የገንዘብ ማካካሻ ተወስኗል' },
    { id: 3, title: 'የትራፊክ አደጋ', titleEn: 'Traffic Accident', titleTi: 'ሓደጋ መንገዲ', titleOm: 'Balaa Tiraafikaa', caseNo: 'ጉዳይ #12347', date: 'ሐምሌ 2, 2016', status: 'በሂደት ላይ', statusEn: 'In Progress', icon: '🚗',
      details: 'ሁለት ተሽከርካሪዎች የተጋጨበት አደጋ። አንድ ሹፌር ቀይ መብራት በማስታወቅ ተከሷል። የአካል ጉዳትና የንብረት ጉዳት ተከስቷል። የኢንሹራንስ ማካካሻ ጉዳይም ተጨምሯል።', court: 'የትራፊክ ፍርድ ቤት', nextHearing: 'ሐምሌ 20, 2016 በ 2:00 ከሰዓት' },
    { id: 4, title: 'የንግድ ውል ክርክር', titleEn: 'Business Contract Dispute', titleTi: 'ግጭት ውዕል ንግዲ', titleOm: 'Waldhabdee Waliigaltee Daldaalaa', caseNo: 'ጉዳይ #12348', date: 'ግንቦት 20, 2016', status: 'በሽምግልና', statusEn: 'In Mediation', icon: '🤝',
      details: 'ሁለት ኩባንያዎች በአቅርቦት ውል ላይ ክርክር ገብተዋል። አቅራቢው ሙሉ ክፍያ እንዳልተከፈለው ሲከራከር ገዢው ምርቱ በጥራት ደረጃ እንዳልሆነ ይከራከራል። ጉዳዩ አሁን በሽምግልና ላይ ነው።', court: 'የንግድ ሽምግልና ማዕከል', mediator: 'ሸምጋይ ዶ/ር አብዱላሂ መሐመድ' },
    { id: 5, title: 'የቤተሰብ ክርክር', titleEn: 'Family Dispute', titleTi: 'ግጭት ስድራ', titleOm: 'Waldhabdee Maatii', caseNo: 'ጉዳይ #12349', date: 'ሰኔ 10, 2016', status: 'በሂደት ላይ', statusEn: 'In Progress', icon: '👨‍👩‍👧',
      details: 'የልጅ አሳዳጊነት ክርክር። ወላጆቹ የተፋቱ ሲሆን ሁለቱም የልጁን አሳዳጊነት ይፈልጋሉ። ፍርድ ቤቱ የልጁን ፍላጎት ግምት ውስጥ በማስገባት በመመርመር ላይ ነው።', court: 'የቤተሰብ ፍርድ ቤት', nextHearing: 'ነሐሴ 5, 2016 በ 10:00 ጥዋት' },
    { id: 6, title: 'የወንጀል ክስ', titleEn: 'Criminal Case', titleTi: 'ጉዳይ በደል', titleOm: 'Dhimma Yakka', caseNo: 'ጉዳይ #12350', date: 'ሐምሌ 1, 2016', status: 'በሂደት ላይ', statusEn: 'In Progress', icon: '⚔️',
      details: 'የስርቆት ወንጀል ክስ። ተከሳሹ ከመደብር እቃ መስረቁ ተረጋግጧል። የደህንነት ካሜራ ማስረጃ ቀርቧል። ተከሳሹ በዋስትና ተለቋል።', court: 'የወንጀል ፍርድ ቤት', nextHearing: 'ሐምሌ 18, 2016 በ 9:30 ጥዋት' },
    { id: 7, title: 'የመሬት ክርክር', titleEn: 'Land Dispute', titleTi: 'ግጭት መሬት', titleOm: 'Waldhabdee Lafa', caseNo: 'ጉዳይ #12351', date: 'ሰኔ 5, 2016', status: 'በሂደት ላይ', statusEn: 'In Progress', icon: '🗺️',
      details: 'ሁለት ባለይዞታዎች በመሬት ድንበር ላይ ክርክር ገብተዋል። የመሬት መዝገብ ቤት ሰነዶች እየተመረመሩ ነው። የከተማ አስተዳደር እርምጃ እንዲወስድ ተጠይቋል።', court: 'የመሬት አስተዳደር ፍርድ ቤት', nextHearing: 'ነሐሴ 1, 2016 በ 11:00 ጥዋት' }
];

const lawyersData = [
    { id: 1, name: 'ጠበቃ አበበ ተሰማ', nameEn: 'Att. Abebe Tesema', nameTi: 'ጠበቓ አበበ ተሰማ', nameOm: 'Lab. Abaabaa Tassamaa', specialty: 'የወንጀል መብት ስፔሻሊስት', specialtyEn: 'Criminal Law Specialist', experience: '15 ዓመት ልምድ', rating: '⭐⭐⭐⭐⭐', ratingNum: 4.9, icon: '👨‍⚖️',
      education: 'LL.M በወንጀል ሕግ - አዲስ አበባ ዩኒቨርሲቲ\nLL.B በሕግ - ሃዋሳ ዩኒቨርሲቲ', phone: '+251-911-234567', email: 'abebe.tesema@legal.et', location: 'ቦሌ፣ አዲስ አበባ', cases: 234, wins: 198,
      bio: 'ጠበቃ አበበ በወንጀል መብት ላይ የተካነ ሲሆን በርካታ ታዋቂ ጉዳዮችን አሸንፏል። ለደንበኞቹ ምርጥ አገልግሎት ይሰጣል።', languages: 'አማርኛ፣ እንግሊዝኛ፣ ኦሮምኛ' },
    { id: 2, name: 'ጠበቃ ሳራ ገብሩ', nameEn: 'Att. Sara Gebru', nameTi: 'ጠበቓ ሳራ ገብሩ', nameOm: 'Lab. Saaraa Gabruu', specialty: 'የቤተሰብ ህግ ባለሙያ', specialtyEn: 'Family Law Expert', experience: '12 ዓመት ልምድ', rating: '⭐⭐⭐⭐⭐', ratingNum: 4.8, icon: '👩‍⚖️',
      education: 'LL.M በቤተሰብ ሕግ - ጎንደር ዩኒቨርሲቲ\nLL.B በሕግ - አዲስ አበባ ዩኒቨርሲቲ', phone: '+251-911-345678', email: 'sara.gebru@legal.et', location: 'ሜክሲኮ፣ አዲስ አበባ', cases: 189, wins: 156,
      bio: 'ጠበቃ ሳራ በቤተሰብ ጉዳዮች ላይ ልዩ ትኩረት ይሰጣሉ። በልጅ አሳዳጊነት እና በጋብቻ ክርክሮች ላይ ልምድ አላቸው።', languages: 'አማርኛ፣ እንግሊዝኛ፣ ትግርኛ' },
    { id: 3, name: 'ጠበቃ መስፍን ኃይሉ', nameEn: 'Att. Mesfin Hailu', nameTi: 'ጠበቓ መስፍን ኃይሉ', nameOm: 'Lab. Masf anaa Haayiluu', specialty: 'የንግድ ህግ አማካሪ', specialtyEn: 'Corporate Law Advisor', experience: '20 ዓመት ልምድ', rating: '⭐⭐⭐⭐', ratingNum: 4.7, icon: '👨‍💼',
      education: 'LL.M በንግድ ሕግ - ለንደን ዩኒቨርሲቲ\nLL.B በሕግ - አዲስ አበባ ዩኒቨርሲቲ', phone: '+251-911-456789', email: 'mesfin.hailu@legal.et', location: 'ቦሌ፣ አዲስ አበባ', cases: 312, wins: 267,
      bio: 'ጠበቃ መስፍን በንግድ እና በኮርፖሬት ህግ ላይ ሰፊ ልምድ ያላቸው ሲሆን ብዙ ትላልቅ ኩባንያዎችን ያማከራሉ።', languages: 'አማርኛ፣ እንግሊዝኛ፣ ፈረንሳይኛ' },
    { id: 4, name: 'ጠበቃ ሄለን ታደሰ', nameEn: 'Att. Helen Tadesse', nameTi: 'ጠበቓ ሄለን ታደሰ', nameOm: 'Lab. Heelan Taaddasaa', specialty: 'የሠራተኛ መብት ተሟጋች', specialtyEn: 'Labor Rights Advocate', experience: '8 ዓመት ልምድ', rating: '⭐⭐⭐⭐⭐', ratingNum: 4.9, icon: '👩‍💼',
      education: 'LL.M በሥራ ሕግ - መቀሌ ዩኒቨርሲቲ\nLL.B በሕግ - ጅማ ዩኒቨርሲቲ', phone: '+251-911-567890', email: 'helen.tadesse@legal.et', location: 'ፒያሳ፣ አዲስ አበባ', cases: 145, wins: 128,
      bio: 'ጠበቃ ሄለን የሠራተኞችን መብት ለማስከበር ትታገላለች። በስራ ውል ክርክሮች ላይ ልዩ ችሎታ አላቸው።', languages: 'አማርኛ፣ እንግሊዝኛ፣ ኦሮምኛ' },
    { id: 5, name: 'ጠበቃ ዳኒኤል አለማየሁ', nameEn: 'Att. Daniel Alemayehu', nameTi: 'ጠበቓ ዳኒኤል አለማየሁ', nameOm: 'Lab. Daanieel Alemaayahuu', specialty: 'የንብረት ህግ ባለሙያ', specialtyEn: 'Property Law Expert', experience: '18 ዓመት ልምድ', rating: '⭐⭐⭐⭐⭐', ratingNum: 4.8, icon: '👨‍⚖️',
      education: 'LL.M በንብረት ሕግ - አዲስ አበባ ዩኒቨርሲቲ\nLL.B በሕግ - ባህር ዳር ዩኒቨርሲቲ', phone: '+251-911-678901', email: 'daniel.alemayehu@legal.et', location: 'ቦሌ፣ አዲስ አበባ', cases: 278, wins: 241,
      bio: 'ጠበቃ ዳኒኤል በመሬት እና በንብረት ክርክሮች ላይ የተካኑ ሲሆን ብዙ ውስብስብ ጉዳዮችን ፈትተዋል።', languages: 'አማርኛ፣ እንግሊዝኛ' },
    { id: 6, name: 'ጠበቃ ፋጢማ መሐመድ', nameEn: 'Att. Fatima Mohammed', nameTi: 'ጠበቓ ፋጢማ መሐመድ', nameOm: 'Lab. Faaxumaa Mahammad', specialty: 'የሸማቾች መብት ተሟጋች', specialtyEn: 'Consumer Rights Advocate', experience: '10 ዓመት ልምድ', rating: '⭐⭐⭐⭐', ratingNum: 4.6, icon: '👩‍⚖️',
      education: 'LL.M በንግድ ሕግ - ሃዋሳ ዩኒቨርሲቲ\nLL.B በሕግ - ድሬ ዳዋ ዩኒቨርሲቲ', phone: '+251-911-789012', email: 'fatima.mohammed@legal.et', location: 'ቦሌ፣ አዲስ አበባ', cases: 167, wins: 139,
      bio: 'ጠበቃ ፋጢማ የሸማቾችን መብት ለማስከበር ትታገላለች። በጥራት ቁጥጥር እና በሸማች ጥበቃ ጉዳዮች ላይ ልምድ አላቸው።', languages: 'አማርኛ፣ እንግሊዝኛ፣ ኦሮምኛ፣ አረብኛ' },
    { id: 7, name: 'ጠበቃ ብርሃኑ ወልዴ', nameEn: 'Att. Birhanu Woldé', nameTi: 'ጠበቓ ብርሃኑ ወልዴ', nameOm: 'Lab. Birhaanuu Waldee', specialty: 'የህገ-መንግስት ህግ ስፔሻሊስት', specialtyEn: 'Constitutional Law Specialist', experience: '25 ዓመት ልምድ', rating: '⭐⭐⭐⭐⭐', ratingNum: 5.0, icon: '👨‍⚖️',
      education: 'PhD በሕገ-መንግስት ሕግ - ሃርቫርድ ዩኒቨርሲቲ\nLL.M - ኦክስፎርድ ዩኒቨርሲቲ\nLL.B - አዲስ አበባ ዩኒቨርሲቲ', phone: '+251-911-890123', email: 'birhanu.wolde@legal.et', location: 'ቦሌ፣ አዲስ አበባ', cases: 423, wins: 391,
      bio: 'ጠበቃ ብርሃኑ በሀገሪቱ ካሉ በጣም የተከበሩ የህግ ባለሙያዎች አንዱ ሲሆን በህገ-መንግስት ህግ ላይ ብዙ መጽሃፎችን ጽፈዋል።', languages: 'አማርኛ፣ እንግሊዝኛ፣ ፈረንሳይኛ፣ ጀርመንኛ' }
];

const documentsData = [
    { id: 1, name: 'የውል ስምምነት ቅጽ', nameEn: 'Contract Agreement Form', nameTi: 'ቅጽ ውዕል ስምምዕነት', nameOm: 'Unka Waliigaltee', type: 'PDF', size: '245 KB', date: 'ሐምሌ 10, 2016', icon: '📄', category: 'ውል', downloads: 1234,
      description: 'ለተለያዩ የንግድ ስምምነቶች የሚውል መስፈርታዊ የውል ቅጽ። ሁሉንም አስፈላጊ ምዕራፎችን ያካተተ ነው።' },
    { id: 2, name: 'የፍርድ ቤት ማመልከቻ', nameEn: 'Court Application Form', nameTi: 'ቅጽ መመልከቲ ፍርዲ', nameOm: 'Unka Iyyannoo Mana Murtii', type: 'Word', size: '128 KB', date: 'ሐምሌ 8, 2016', icon: '📝', category: 'ፍርድ ቤት', downloads: 892,
      description: 'ለፍርድ ቤት ክስ ለማቅረብ የሚውል ማመልከቻ ቅጽ። በቀላሉ መሙላት የሚቻል ነው።' },
    { id: 3, name: 'የውክልና ሰነድ', nameEn: 'Power of Attorney', nameTi: 'ሰነድ ውክልና', nameOm: 'Ragaa Bakka Bu\'iinsaa', type: 'PDF', size: '186 KB', date: 'ሰኔ 25, 2016', icon: '✍️', category: 'ውክልና', downloads: 1567,
      description: 'ሌላ ሰው በእርስዎ ምትክ እርምጃ እንዲወስድ የሚፈቅድ ህጋዊ ሰነድ። በሁለቱም ወገኖች መፈረም አለበት።' },
    { id: 4, name: 'የማስረጃ ሰነድ', nameEn: 'Evidence Document', nameTi: 'ሰነድ መርትዖ', nameOm: 'Ragaa Ragaa', type: 'PDF', size: '532 KB', date: 'ሰኔ 20, 2016', icon: '📑', category: 'ማስረጃ', downloads: 723,
      description: 'ለፍርድ ቤት ማስረጃ ለማቅረብ የሚውል የሰነድ አብነት። የተለያዩ የማስረጃ ዓይነቶችን ያካተተ ነው።' },
    { id: 5, name: 'የጋብቻ ምዝገባ ቅጽ', nameEn: 'Marriage Registration Form', nameTi: 'ቅጽ ምዝገባ ምርዓው', nameOm: 'Unka Galmee Fuudhaa', type: 'PDF', size: '198 KB', date: 'ሰኔ 15, 2016', icon: '💑', category: 'ቤተሰብ', downloads: 2341,
      description: 'ጋብቻን በህጋዊ መንገድ ለመመዝገብ የሚያስፈልግ ቅጽ። የሁለቱም ወገኖች መረጃ ያስፈልጋል።' },
    { id: 6, name: 'የመሬት የይዞታ ማረጋገጫ', nameEn: 'Land Holding Certificate', nameTi: 'መረጋገጺ ይዞታ መሬት', nameOm: 'Ragaa Mirkaneessaa Qabeenya Lafa', type: 'PDF', size: '312 KB', date: 'ሰኔ 1, 2016', icon: '🏘️', category: 'መሬት', downloads: 1890,
      description: 'የመሬት ይዞታን የሚያረጋግጥ ህጋዊ ሰነድ። ከከተማ አስተዳደር ጋር መመዝገብ አለበት።' },
    { id: 7, name: 'የንግድ ፈቃድ ማመልከቻ', nameEn: 'Business License Application', nameTi: 'መመልከቲ ፍቓድ ንግዲ', nameOm: 'Iyyannoo Hayyama Daldaalaa', type: 'Word', size: '156 KB', date: 'ግንቦት 20, 2016', icon: '🏪', category: 'ንግድ', downloads: 3456,
      description: 'አዲስ ንግድ ለመክፈት የሚያስፈልግ የፈቃድ ማመልከቻ ቅጽ። ሙሉ የንግዱን መረጃ ማካተት ያስፈልጋል።' }
];

// 7 Ethiopian Legal Codes Data
const ethiopianCodes = {
    criminal: {
        id: 1,
        title: 'የወንጀል ህግ',
        titleEn: 'Criminal Code',
        number: 'ህግ ቁጥር 414/2004',
        icon: '⚖️',
        description: 'የኢትዮጵያ የወንጀል ህግ ወንጀሎችን፣ ቅጣቶችን እና የፍርድ ሂደቶችን የሚመለከት ነው።',
        sections: [
            { title: 'መጽሃፍ 1 - አጠቃላይ ድንጋጌዎች', articles: 'አንቀጽ 1-100', content: 'የወንጀል ተጠያቂነትን መሰረታዊ መርሆዎች፣ የጊዜ ገደብ፣ የወንጀል ተዋደጅነት እና የሞራል ተጠያቂነትን ይመለከታል።' },
            { title: 'መጽሃፍ 2 - ቅጣቶች', articles: 'አንቀጽ 101-150', content: 'የተለያዩ የቅጣት አይነቶች፣ ከሞት ቅጣት እስከ የገንዘብ መቀጮ፣ የእስራት ጊዜ እና የቅጣት መቀነስ ምክንያቶችን ይገልጻል።' },
            { title: 'መጽሃፍ 3 - ወንጀሎች በሰው ላይ', articles: 'አንቀጽ 151-250', content: 'ግድያ፣ የአካል ጉዳት፣ አስገድዶ መድፈር፣ ጠለፋ እና ሌሎች በሰው አካል ላይ የሚፈጸሙ ወንጀሎችን ይመለከታል።' },
            { title: 'መጽሃፍ 4 - ወንጀሎች በንብረት ላይ', articles: 'አንቀጽ 251-350', content: 'ስርቆት፣ ዝርፊያ፣ ማጭበርበር፣ ማጭበርበር እና ሌሎች የንብረት ወንጀሎችን ይመለከታል።' },
            { title: 'መጽሃፍ 5 - የመንግስት ወንጀሎች', articles: 'አንቀጽ 351-450', content: 'ሙስና፣ የስልጣን አላግባብ መጠቀም፣ የመንግስት ሰነድ ማጭበርበር እና በመንግስት ሰራተኞች የሚፈጸሙ ወንጀሎችን ይመለከታል።' },
            { title: 'መጽሃፍ 6 - የትራፊክ ወንጀሎች', articles: 'አንቀጽ 451-500', content: 'በመንገድ ትራፊክ ደንብ አለመታዘዝ፣ የመንዳት ፈቃድ ያለመኖር እና ሌሎች የትራፊክ ተዛማጅ ወንጀሎችን ይመለከታል።' }
        ]
    },
    civil: {
        id: 2,
        title: 'የሲቪል ህግ',
        titleEn: 'Civil Code',
        number: 'አዋጅ ቁጥር 165/1960',
        icon: '📜',
        description: 'የኢትዮጵያ የሲቪል ህግ የግል ሰዎችን፣ የቤተሰብን፣ የንብረትን እና የውል መብቶችን የሚመለከት ነው።',
        sections: [
            { title: 'መጽሃፍ 1 - የሰዎች ህግ', articles: 'አንቀጽ 1-100', content: 'የግል መብቶች፣ መኖሪያ፣ ስም፣ ዜግነት እና ሌሎች የግል ማንነት ተዛማጅ ጉዳዮችን ይመለከታል।' },
            { title: 'መጽሃፍ 2 - የቤተሰብ ህግ', articles: 'አንቀጽ 101-300', content: 'ጋብቻ፣ ፍቺ፣ የልጅ አሳዳጊነት፣ ውርስ እና ሌሎች የቤተሰብ ጉዳዮችን ይመለከታል።' },
            { title: 'መጽሃፍ 3 - የንብረት ህግ', articles: 'አንቀጽ 301-500', content: 'የንብረት ይዞታ፣ አጠቃቀም፣ ማስተላለፍ እና ሌሎች የንብረት መብቶችን ይመለከታል።' },
            { title: 'መጽሃፍ 4 - የውል ህግ', articles: 'አንቀጽ 501-700', content: 'ውል መደረግ፣ መፈጸም፣ መጣስ እና ስምምነቶችን የሚመለከት ነው።' },
            { title: 'መጽሃፍ 5 - የንግድ ስምምነቶች', articles: 'አንቀጽ 701-900', content: 'ሽያጭ፣ ኪራይ፣ ብድር፣ ዋስትና እና ሌሎች የንግድ ውሎችን ይመለከታል።' }
        ]
    },
    commercial: {
        id: 3,
        title: 'የንግድ ህግ',
        titleEn: 'Commercial Code',
        number: 'ህግ ቁጥር 166/1960',
        icon: '🏢',
        description: 'የንግድ ድርጅቶችን፣ የንግድ ስምምነቶችን እና የንግድ ሥራዎችን የሚመለከት ነው።',
        sections: [
            { title: 'መጽሃፍ 1 - ነጋዴዎች', articles: 'አንቀጽ 1-100', content: 'ነጋዴ መሆን፣ የንግድ ምዝገባ፣ የንግድ ስም እና ሌሎች የነጋዴዎችን ግዴታዎች ይመለከታል።' },
            { title: 'መጽሃፍ 2 - የንግድ ማህበራት', articles: 'አንቀጽ 101-300', content: 'የሼር ማህበር፣ የግል ማህበር፣ የትርፍ ማህበር እና ሌሎች የንግድ ድርጅት አይነቶችን ይመለከታል።' },
            { title: 'መጽሃፍ 3 - የንግድ ሰነዶች', articles: 'አንቀጽ 301-400', content: 'ቼክ፣ ወረቀት ብድር፣ የመክፈያ ትዕዛዝ እና ሌሎች የንግድ ሰነዶችን ይመለከታል።' },
            { title: 'መጽሃፍ 4 - የባንክ ስራዎች', articles: 'አንቀጽ 401-500', content: 'የባንክ አገልግሎት፣ ብድር፣ ተቀማጭ፣ ማስተላለፍ እና ሌሎች የባንክ ተግባራትን ይመለከታል።' },
            { title: 'መጽሃፍ 5 - መድን', articles: 'አንቀጽ 501-600', content: 'የመድን ውል፣ ስኬት፣ ማካካሻ እና የመድን አይነቶችን ይመለከታል።' }
        ]
    },
    family: {
        id: 4,
        title: 'የቤተሰብ ህግ',
        titleEn: 'Family Code',
        number: 'ህግ ቁጥር 213/2000',
        icon: '👨‍👩‍👧',
        description: 'ጋብቻን፣ ፍቺን፣ የልጅ አሳዳጊነትን እና ሌሎች የቤተሰብ ጉዳዮችን የሚመለከት ነው።',
        sections: [
            { title: 'ምዕራፍ 1 - ጋብቻ', articles: 'አንቀጽ 1-50', content: 'የጋብቻ ውል፣ ቅድመ ሁኔታዎች፣ የጋብቻ ምዝገባ እና የባለትዳሮች መብቶች ይመለከታል።' },
            { title: 'ምዕራፍ 2 - የጋብቻ ውጤቶች', articles: 'አንቀጽ 51-100', content: 'የባለትዳሮች ግዴታዎች፣ የንብረት አስተዳደር፣ የወጪ ክፍፍል እና የጋብቻ ተጽእኖዎችን ይመለከታል።' },
            { title: 'ምዕራፍ 3 - ፍቺ', articles: 'አንቀጽ 101-150', content: 'የፍቺ ምክንያቶች፣ ሂደት፣ የንብረት ክፍፍል እና የልጆች አሳዳጊነትን ይመለከታል።' },
            { title: 'ምዕራፍ 4 - የልጆች መብቶች', articles: 'አንቀጽ 151-200', content: 'የልጆች መብቶች፣ ግዴታዎች፣ አሳዳጊነት፣ ማስተዳደር እና ጥበቃን ይመለከታል።' },
            { title: 'ምዕራፍ 5 - ጉዲፈቻ', articles: 'አንቀጽ 201-250', content: 'የጉዲፈቻ ሂደት፣ ቅድመ ሁኔታዎች፣ ውጤቶች እና የጉዲፈቻ ማቋረጥን ይመለከታል።' }
        ]
    },
    labor: {
        id: 5,
        title: 'የሥራ አዋጅ',
        titleEn: 'Labor Proclamation',
        number: 'አዋጅ ቁጥር 1156/2019',
        icon: '👷',
        description: 'የሠራተኞችን መብቶች፣ የሥራ ሁኔታዎችን እና የሥራ ስምምነቶችን የሚመለከት ነው።',
        sections: [
            { title: 'ምዕራፍ 1 - አጠቃላይ ድንጋጌዎች', articles: 'አንቀጽ 1-20', content: 'የሥራ ህግ ግቦች፣ ተፈጻሚነት፣ ትርጉሞች እና መሰረታዊ መርሆዎችን ይመለከታል።' },
            { title: 'ምዕራፍ 2 - የሥራ ውል', articles: 'አንቀጽ 21-50', content: 'የሥራ ውል መደረግ፣ ዓይነቶች፣ ጊዜ፣ መፈጸም እና ማቋረጥን ይመለከታል።' },
            { title: 'ምዕራፍ 3 - የሥራ ሰዓት እና እረፍት', articles: 'አንቀጽ 51-80', content: 'መደበኛ የሥራ ሰዓት፣ የሰርግ ሰዓት፣ ዕረፍቶች፣ ዓመታዊ ፈቃድ እና በዓላትን ይመለከታል።' },
            { title: 'ምዕራፍ 4 - ደመወዝ', articles: 'አንቀጽ 81-120', content: 'ደመወዝ አወሳሰን፣ ክፍያ፣ ደሐቂስ፣ ጉርሻ እና የክፍያ ጥበቃን ይመለከታል።' },
            { title: 'ምዕራፍ 5 - የሥራ ደህንነት', articles: 'አንቀጽ 121-150', content: 'የሥራ አካባቢ ደህንነት፣ ጤና፣ የመከላከያ መሳሪያዎች እና አደጋ መከላከልን ይመለከታል።' },
            { title: 'ምዕራፍ 6 - የጉልበት ማህበራት', articles: 'አንቀጽ 151-200', content: 'የሠራተኛ ማህበራት መብቶች፣ ግዴታዎች፣ አደረጃጀት እና የጋራ ድርድርን ይመለከታል።' }
        ]
    },
    tax: {
        id: 6,
        title: 'የግብር አዋጅ',
        titleEn: 'Tax Proclamation',
        number: 'አዋጅ ቁጥር 979/2016',
        icon: '💰',
        description: 'የገቢ ግብር፣ የእሴት ተ ደ ታ ታክስ እና ሌሎች ታክሶችን የሚመለከት ነው።',
        sections: [
            { title: 'ምዕራፍ 1 - የገቢ ታክስ', articles: 'አንቀጽ 1-50', content: 'የግል እና የንግድ ገቢ ታክስ፣ ተመን፣ ቅነሳዎች እና የታክስ ስሌትን ይመለከታል።' },
            { title: 'ምዕራፍ 2 - የእሴት ተ ደ ታ ታክስ (ቫት)', articles: 'አንቀጽ 51-100', content: 'ቫት መመዝገብ፣ መጠን፣ ከብ መጠን፣ ማስመዝገብ እና መመለስን ይመለከታል።' },
            { title: 'ምዕራፍ 3 - የስኬት ታክስ', articles: 'አንቀጽ 101-130', content: 'የድርጅት ትርፍ ታክስ፣ ተመን፣ ቅነሳዎች እና የታክስ ጊዜን ይመለከታል።' },
            { title: 'ምዕራፍ 4 - የቅጣት እና ቅጣቶች', articles: 'አንቀጽ 131-150', content: 'የዘግይቶ ማስመዝገብ ቅጣት፣ የታክስ ማጭበርበር ቅጣት እና ሌሎች ቅጣቶችን ይመለከታል።' },
            { title: 'ምዕራፍ 5 - የታክስ አስተዳደር', articles: 'አንቀጽ 151-200', content: 'የታክስ ባለስልጣን፣ ኦዲት፣ ክርክር፣ ይግባኝ እና የታክስ ስርዓትን ይመለከታል።' }
        ]
    },
    constitution: {
        id: 7,
        title: 'የኢትዮጵያ ሕገ መንግሥት',
        titleEn: 'Constitution of Ethiopia',
        number: 'ሕገ መንግሥት 1995',
        icon: '📖',
        description: 'የኢትዮጵያ ፌዴራላዊ ዴሞክራሲያዊ ሪፐብሊክ ሕገ መንግሥት መሰረታዊ መርሆዎችን የሚመለከት ነው።',
        sections: [
            { title: 'ምዕራፍ 1 - አጠቃላይ ድንጋጌዎች', articles: 'አንቀጽ 1-12', content: 'የሕገ መንግሥቱ የበላይነት፣ የሀገሪቱ መሰረቶች፣ የፌዴራል መዋቅር እና መሰረታዊ መርሆዎችን ይመለከታል።' },
            { title: 'ምዕራፍ 2 - የሰብአዊ መብቶች', articles: 'አንቀጽ 13-44', content: 'የዜጎች መብቶች እና ነፃነቶች፣ የእኩልነት መብት፣ የመናገር ነፃነት፣ የማሰብ ነፃነት እና ሌሎች መሰረታዊ መብቶችን ይመለከታል።' },
            { title: 'ምዕራፍ 3 - ብሔራዊ መብቶች', articles: 'አንቀጽ 39-47', content: 'የብሔር እና ብሔረሰቦች መብቶች፣ ራስን የማስተዳደር መብት፣ የቋንቋ እና ባህል መብቶችን ይመለከታል።' },
            { title: 'ምዕራፍ 4 - የመንግስት መዋቅር', articles: 'አንቀጽ 45-106', content: 'የሕግ አውጭ፣ የአስፈፃሚ እና የዳኝነት አካላት አደረጃጀት፣ ሥልጣን እና ተግባራትን ይመለከታል።' },
            { title: 'ምዕራፍ 5 - የሕገ መንግሥት ማሻሻያ', articles: 'አንቀጽ 104-106', content: 'የሕገ መንግሥት ማሻሻያ ሂደት፣ ቅድመ ሁኔታዎች እና ማፅደቅን ይመለከታል።' }
        ]
    }
};

// Translation data
const translations = {
    am: {
        app_name: 'ሚዛን', app_subtitle: 'የኢትዮጵያ የህግ AI ረዳት', theme: 'ቀለም', listening: 'እየሰማለሁ...',
        menu_laws: 'ህጎች', menu_cases: 'ጉዳዮች', menu_lawyers: 'ጠበቆች', menu_documents: 'ሰነዶች',
        features_title: '✨ አስገራሚ ባህሪያት', feature_ai: 'AI የህግ ምክር', feature_ai_desc: 'ፈጣን እና ትክክለኛ መልስ',
        feature_voice: 'የድምጽ ፍለጋ', feature_voice_desc: 'በአማርኛ ይጠይቁ',
        feature_library: 'የህግ ቤተ-መጻሕፍት', feature_library_desc: 'ሙሉ የኢትዮጵያ ህጎች',
        nav_home: 'መነሻ', nav_search: 'ፍለጋ', nav_saved: 'የተቀመጡ', nav_profile: 'መገለጫ',
        back_home: '← ወደ መነሻ', back: '← ተመለስ', search_results: '🔍 የፍለጋ ውጤቶች', for_query: 'ለ',
        ethiopian_laws: '📖 የኢትዮጵያ ህጎች', legal_cases: '⚖️ የፍርድ ጉዳዮች',
        expert_lawyers: '👨‍⚖️ ባለሙያ ጠበቆች', legal_documents: '📝 የህግ ሰነዶች',
        profile_title: '👤 የተጠቃሚ መገለጫ', saved_items: '❤️ የተቀመጡ ንጥሎች',
        view_details: 'ዝርዝር ይመልከቱ', book_appointment: '📅 ቀጠሮ ያስይዙ', download: '📥 አውርድ',
        case_info: 'የጉዳይ መረጃ', case_summary: 'የጉዳዩ ማጠቃለያ', next_hearing: 'ቀጣይ ስብሰባ',
        education: 'የትምህርት ደረጃ', experience: 'ልምድ', contact: 'ግንኙነት', rating: 'ደረጃ',
        total_cases: 'ጠቅላላ ጉዳዮች', won_cases: 'የተሸነፉ ጉዳዮች', languages: 'ቋንቋዎች',
        description: 'መግለጫ', downloads_count: 'የወረዱ',
        settings: 'ቅንብሮች', notifications: 'ማሳወቂያዎች', language: 'ቋንቋ',
        app_customization: 'የመተግበሪያ ማበጀት', notification_prefs: 'የማሳወቂያ ምርጫዎች',
        help_support: 'እገዛ እና ድጋፍ', help_center: 'የእገዛ ማዕከል', about: 'ስለ ሚዛን',
        dark_mode: 'ጨለማ ቀለም', dark_mode_desc: 'ወደ ጨለማ ገጽታ ይቀይሩ',
        voice_search: 'የድምጽ ፍለጋ', voice_search_desc: 'የድምጽ ትዕዛዞችን ያንቁ',
        animations: 'እንቅስቃሴዎች', animations_desc: 'የUI እንቅስቃሴዎችን ያንቁ',
        auto_save: 'በራስ-ሰር አስቀምጥ', auto_save_desc: 'ፍለጋዎችን በራስ-ሰር ያስቀምጡ',
        reset: 'ዳግም ያስጀምሩ', push_notifications: 'ግፊት ማሳወቂያዎች',
        push_desc: 'የግፊት ማሳወቂያዎችን ይቀበሉ', case_updates: 'የጉዳይ ማሻሻያዎች',
        case_updates_desc: 'በተቀመጡ ጉዳዮች ላይ ማሻሻያዎችን ያግኙ',
        new_laws: 'አዳዲስ ህጎች', new_laws_desc: 'ስለ አዲስ ህግ ያሳውቁ',
        email_notifications: 'የኢሜይል ማሳወቂያዎች', email_desc: 'የኢሜይል ማሻሻያዎችን ይቀበሉ',
        notification_tip: 'እርስዎ አሉዎት', active_notifications: 'ንቁ ማሳወቂያዎች',
        clear_all: 'ሁሉንም አጽዳ', select_language: 'የሚፈልጉትን ቋንቋ ይምረጡ',
        faq: 'ተደጋጋሚ ጥያቄዎች', faq_desc: 'በተደጋጋሚ የሚጠየቁ ጥያቄዎች',
        contact_support: 'ድጋፍን ያነጋግሩ', contact_desc: 'ኢሜይል: support@mizan.et',
        phone_support: 'የስልክ ድጋፍ', live_chat: 'የቀጥታ ውይይት',
        chat_desc: 'ከቡድናችን ጋር ይወያዩ', user_guide: 'የተጠቃሚ መመሪያ',
        guide_desc: 'ሙሉ የመተግበሪያ ሰነድ', about_desc: 'ሚዛን በAI የሚሰራ የኢትዮጵያ የህግ ረዳት ሲሆን የህግ መረጃን ለሁሉም ሰው ተደራሽ ለማድረግ የተነደፈ ነው።',
        features: 'ባህሪያት', developed_by: 'የተዘጋጀው በ', copyright: '© 2024 ሚዛን። ሁሉም መብቶች የተጠበቁ ናቸው።',
        privacy: 'ግላዊነት', terms: 'ውሎች',
        ai_desc: 'በበርካታ ቋንቋዎች በAI የሚሰራ የህግ ምክር ያግኙ',
        your_question: 'የእርስዎ የህግ ጥያቄ', ai_placeholder: 'የህግ ጥያቄዎን እዚህ ይጻፉ...',
        select_category: 'ምድብ ይምረጡ', general: 'አጠቃላይ', family_law: 'የቤተሰብ ህግ',
        criminal_law: 'የወንጀል ህግ', commercial_law: 'የንግድ ህግ', labor_law: 'የሥራ ህግ',
        property_law: 'የንብረት ህግ', tax_law: 'የግብር ህግ', get_advice: 'AI ምክር ያግኙ',
        ai_response: 'AI ምላሽ', ai_disclaimer: 'የAI ምክር ለመረጃ ዓላማ ብቻ ነው። ለይፋዊ የህግ ምክር እባክዎ የተፈቀደለት ጠበቃን ያማክሩ።',
        please_enter_question: 'እባክዎ ጥያቄዎን ያስገቡ', analyzing: 'ጥያቄዎን በመመርመር ላይ...',
        recommendation: 'ምክር', consult_lawyer: 'ለይፋዊ የህግ ምክር እባክዎ በ', law: 'ህግ ላይ ልዩ የሆነ የተፈቀደለት ጠበቃን ያማክሩ',
        find_lawyer: 'ጠበቃ ያግኙ', sections: 'ምዕራፎች', note: 'ማስታወሻ',
        code_disclaimer: 'ይህ ማጠቃለያ ነው። ለሙሉ የህግ ጽሁፍ እባክዎ ይፋዊውን መንግስት ህትመት ይመልከቱ ወይም የህግ ባለሙያን ያማክሩ።',
        find_specialist: 'ስፔሻሊስት ያግኙ', law_specialists: 'የህግ ስፔሻሊስቶች', view_all: 'ሁሉንም ይመልከቱ',
        saved_success: 'በተሳካ ሁኔታ ተቀምጧል!', already_saved: 'ይህ ንጥል ቀድሞውኑ ተቀምጧል።',
        no_saved_items: 'ገና ያልተቀመጠ ንጥል የለም', save_tip: 'ህጎችን፣ ጉዳዮችን፣ ጠበቆችን እና ሰነዶችን ያስቀምጡ በቀላሉ ለማግኘት',
        saved: 'የተቀመጠ', no_results: 'ምንም ውጤት አልተገኘም', try_different: 'የተለየ የፍለጋ ቃል ይሞክሩ'
    },
    en: {
        app_name: 'Mizan', app_subtitle: 'Ethiopian Legal AI Assistant', theme: 'Theme', listening: 'Listening...',
        menu_laws: 'Laws', menu_cases: 'Cases', menu_lawyers: 'Lawyers', menu_documents: 'Documents',
        features_title: '✨ Amazing Features', feature_ai: 'AI Legal Advice', feature_ai_desc: 'Fast and accurate answers',
        feature_voice: 'Voice Search', feature_voice_desc: 'Ask in Amharic',
        feature_library: 'Legal Library', feature_library_desc: 'Complete Ethiopian Laws',
        nav_home: 'Home', nav_search: 'Search', nav_saved: 'Saved', nav_profile: 'Profile',
        back_home: '← Back to Home', back: '← Back', search_results: '🔍 Search Results', for_query: 'for',
        ethiopian_laws: '📖 Ethiopian Laws', legal_cases: '⚖️ Legal Cases',
        expert_lawyers: '👨‍⚖️ Expert Lawyers', legal_documents: '📝 Legal Documents',
        profile_title: '👤 User Profile', saved_items: '❤️ Saved Items',
        view_details: 'View Details', book_appointment: '📅 Book Appointment', download: '📥 Download',
        case_info: 'Case Information', case_summary: 'Case Summary', next_hearing: 'Next Hearing',
        education: 'Education', experience: 'Experience', contact: 'Contact', rating: 'Rating',
        total_cases: 'Total Cases', won_cases: 'Won Cases', languages: 'Languages',
        description: 'Description', downloads_count: 'Downloads',
        settings: 'Settings', notifications: 'Notifications', language: 'Language',
        app_customization: 'App customization', notification_prefs: 'Notification preferences',
        help_support: 'Help & Support', help_center: 'Help center', about: 'About Mizan',
        dark_mode: 'Dark Mode', dark_mode_desc: 'Switch to dark theme',
        voice_search: 'Voice Search', voice_search_desc: 'Enable voice commands',
        animations: 'Animations', animations_desc: 'Enable UI animations',
        auto_save: 'Auto-Save', auto_save_desc: 'Automatically save searches',
        reset: 'Reset Settings', push_notifications: 'Push Notifications',
        push_desc: 'Receive push notifications', case_updates: 'Case Updates',
        case_updates_desc: 'Get updates on saved cases',
        new_laws: 'New Laws', new_laws_desc: 'Notify about new legislation',
        email_notifications: 'Email Notifications', email_desc: 'Receive email updates',
        notification_tip: 'You have', active_notifications: 'active notifications',
        clear_all: 'Clear All', select_language: 'Select your preferred language',
        faq: 'FAQ', faq_desc: 'Frequently asked questions',
        contact_support: 'Contact Support', contact_desc: 'Email: support@mizan.et',
        phone_support: 'Phone Support', live_chat: 'Live Chat',
        chat_desc: 'Chat with our team', user_guide: 'User Guide',
        guide_desc: 'Complete app documentation', about_desc: 'Mizan is an AI-powered Ethiopian Legal Assistant designed to make legal information accessible to everyone in Ethiopia.',
        features: 'Features', developed_by: 'Developed by', copyright: '© 2024 Mizan. All rights reserved.',
        privacy: 'Privacy', terms: 'Terms',
        ai_desc: 'Get instant AI-powered legal advice in multiple languages',
        your_question: 'Your Legal Question', ai_placeholder: 'Type your legal question here...',
        select_category: 'Select Category', general: 'General', family_law: 'Family Law',
        criminal_law: 'Criminal Law', commercial_law: 'Commercial Law', labor_law: 'Labor Law',
        property_law: 'Property Law', tax_law: 'Tax Law', get_advice: 'Get AI Advice',
        ai_response: 'AI Response', ai_disclaimer: 'AI advice is for informational purposes only. For official legal counsel, please consult a licensed attorney.',
        please_enter_question: 'Please enter your question', analyzing: 'Analyzing your question...',
        recommendation: 'Recommendation', consult_lawyer: 'For official legal advice, please consult with a licensed attorney specialized in', law: 'law',
        find_lawyer: 'Find a Lawyer', sections: 'Sections', note: 'Note',
        code_disclaimer: 'This is a summary. For complete legal text, please refer to official publication or consult a legal professional.',
        find_specialist: 'Find Specialist', law_specialists: 'Law Specialists', view_all: 'View All',
        saved_success: 'Saved successfully!', already_saved: 'This item is already saved.',
        no_saved_items: 'No saved items yet', save_tip: 'Save laws, cases, lawyers, and documents to access them quickly',
        saved: 'Saved', no_results: 'No results found', try_different: 'Try a different search term'
    },
    ti: {
    ti: {
        app_name: 'ሚዛን', app_subtitle: 'ናይ ኢትዮጵያ ሕጋዊ AI ሓጋዚ', theme: 'ቅርጺ', listening: 'ይሰምዕ ኣሎ...',
        menu_laws: 'ሕግታት', menu_cases: 'ጉዳያት', menu_lawyers: 'ጠበቓታት', menu_documents: 'ሰነዳት',
        features_title: '✨ ዓበይቲ ባህርያት', feature_ai: 'AI ሕጋዊ ምኽሪ', feature_ai_desc: 'ቅልጡፍን ትኽክለኛን መልሲ',
        feature_voice: 'ድምጺ ምድላይ', feature_voice_desc: 'ብትግርኛ ሕተት',
        feature_library: 'ቤተ-መጻሕፍቲ ሕግታት', feature_library_desc: 'ዝተማላእ ሕግታት ኢትዮጵያ',
        nav_home: 'ቤት', nav_search: 'ምድላይ', nav_saved: 'ዝተዓቀቡ', nav_profile: 'መግለጺ',
        back_home: '← ናብ ቤት', back: '← ተመለስ', search_results: '🔍 ውጽኢታት ምድላይ', for_query: 'ንገለ',
        ethiopian_laws: '📖 ሕግታት ኢትዮጵያ', legal_cases: '⚖️ ሕጋዊ ጉዳያት',
        expert_lawyers: '👨‍⚖️ ብቕዓት ዘለዎም ጠበቓታት', legal_documents: '📝 ሕጋዊ ሰነዳት',
        profile_title: '👤 መግለጺ ተጠቃሚ', saved_items: '❤️ ዝተዓቀቡ ነገራት',
        view_details: 'ዝርዝር ርአ', book_appointment: '📅 ቆጸራ ሕዙ', download: '📥 አውርድ',
        case_info: 'ሓበሬታ ጉዳይ', case_summary: 'ማጠቃለያ ጉዳይ', next_hearing: 'ዝቕጽል ኣኼባ',
        education: 'ትምህርቲ', experience: 'ተመኩሮ', contact: 'ርክብ', rating: 'ደረጃ',
        total_cases: 'ጠቕላላ ጉዳያት', won_cases: 'ዝዓወቱ ጉዳያት', languages: 'ቋንቋታት',
        description: 'መግለጺ', downloads_count: 'ዝወረዱ'
    },
    om: {
        app_name: 'Mizan', app_subtitle: 'Gargaaraa Seeraa AI Itiyoophiyaa', theme: 'Bifaa', listening: 'Dhaggeeffachaa jira...',
        menu_laws: 'Seerota', menu_cases: 'Dhimmota', menu_lawyers: 'Lallabtoota', menu_documents: 'Qubannawaa',
        features_title: '✨ Amaloota Ajaa\'ibaa', feature_ai: 'Gorsa Seeraa AI', feature_ai_desc: 'Deebii ariifataa fi sirrii',
        feature_voice: 'Barbaacha Sagalee', feature_voice_desc: 'Afaan Oromoon gaafadhu',
        feature_library: 'Mana Kitaabaa Seeraa', feature_library_desc: 'Seerota Itiyoophiyaa guutuu',
        nav_home: 'Mana', nav_search: 'Barbaadi', nav_saved: 'Kuufame', nav_profile: 'Ibsa',
        back_home: '← Gara Manaatti', back: '← Deebi\'i', search_results: '🔍 Bu\'aa Barbaacha', for_query: 'kan',
        ethiopian_laws: '📖 Seerota Itiyoophiyaa', legal_cases: '⚖️ Dhimmota Seeraa',
        expert_lawyers: '👨‍⚖️ Lallabtoota Ogeessaa', legal_documents: '📝 Qubannawaa Seeraa',
        profile_title: '👤 Ibsa Fayyadamaa', saved_items: '❤️ Wantoota Kuufaman',
        view_details: 'Bal\'ina Ilaali', book_appointment: '📅 Beellama Qabadhu', download: '📥 Buufadhu',
        case_info: 'Odeeffannoo Dhimma', case_summary: 'Cuunfaa Dhimma', next_hearing: 'Dhaggeeffannaa Itti Aanu',
        education: 'Barnoota', experience: 'Muuxannoo', contact: 'Quunnamtii', rating: 'Sadarkaa',
        total_cases: 'Dhimmota Ida\'aman', won_cases: 'Dhimmota Mo\'aman', languages: 'Afaanota',
        description: 'Ibsa', downloads_count: 'Buufachiisa'
    }
};

let currentLang = 'am';
let isDarkTheme = false;
let isListening = false;
let recognition = null;

// Legal content for animated background - expanded dataset
const legalContent = [
    'Article 1: All citizens are equal before the law • አንቀጽ 1: ሁሉም ዜጎች በህግ ፊት እኩል ናቸው',
    'Article 2: Every person has the right to liberty and security • አንቀጽ 2: ማንኛውም ሰው ነፃነት እና ደህንነት የማግኘት መብት አለው',
    'Article 3: No one shall be subjected to arbitrary arrest • አንቀጽ 3: ማንም ሰው በዘፈቀደ መታሰር የለበትም',
    'Article 4: Everyone has the right to freedom of expression • አንቀጽ 4: ሁሉም ሰው የመግለጫ ነፃነት መብት አለው',
    'Article 5: The right to property shall be protected • አንቀጽ 5: የንብረት መብት በህግ የተጠበቀ ይሆናል',
    'Article 6: Marriage shall be entered into with free consent • አንቀጽ 6: ጋብቻ በነፃ ፈቃድ መደረግ አለበት',
    'Article 7: Every person has the right to work • አንቀጽ 7: ማንኛውም ሰው የመስራት መብት አለው',
    'Article 8: Education is a fundamental human right • አንቀጽ 8: ትምህርት መሰረታዊ የሰው መብት ነው',
    'Article 9: Everyone has the right to health care • አንቀጽ 9: ሁሉም ሰው የጤና እንክብካቤ የማግኘት መብት አለው',
    'Article 10: The family is the natural unit of society • አንቀጽ 10: ቤተሰብ የህብረተሰብ ተፈጥሯዊ ክፍል ነው',
    'የኢትዮጵያ ፌዴራላዊ ዴሞክራሲያዊ ሪፐብሊክ ህገ መንግስት • Constitution of Ethiopia',
    'የወንጀል ህግ ቁጥር 414/2004 • Criminal Law Code 414/2004',
    'የንግድ ህግ ቁጥር 166/1960 • Commercial Code 166/1960',
    'የሲቪል ህግ • Civil Code • ሕጊ ሲቪል',
    'የቤተሰብ ህግ ቁጥር 213/2000 • Family Law 213/2000',
    'የሥራ አዋጅ ቁጥር 1156/2019 • Labor Proclamation 1156/2019',
    'Justice - ፍትህ - Giustizia - العدالة',
    'Law - ህግ - Seera - القانون',
    'Rights - መብቶች - Mirgii - الحقوق',
    'Freedom - ነፃነት - Bilisummaa - الحرية',
    'Equality - እኩልነት - Walqixummaa - المساواة',
    'Democracy - ዴሞክራሲ - Dimookiraasii - الديمقراطية',
    'Constitution - ህገ መንግስት - Heera Mootummaa - الدستور',
    'Court - ፍርድ ቤት - Mana Murtii - المحكمة',
    'Lawyer - ጠበቃ - Lallabaa - المحامي',
    'Judge - ዳኛ - Abbaa Murtii - القاضي',
    'Criminal Law - የወንጀል ህግ - Seera Yakka',
    'Civil Rights - የሲቪል መብቶች - Mirga Sivilii',
    'Human Rights - የሰብአዊ መብቶች - Mirga Namaa',
    'Legal System - የህግ ስርዓት - Sirna Seeraa',
    'Federal Supreme Court - የፌዴራል ጠቅላይ ፍርድ ቤት',
    'High Court - ከፍተኛ ፍርድ ቤት • Mana Murtii Olaanaa',
    'First Instance Court - የመጀመሪያ ደረጃ ፍርድ ቤት',
    'Appeal - ይግባኝ • Iyyannoo',
    'Evidence - ማስረጃ • Ragaa',
    'Witness - ምስክር • Dhuga Baatuu',
    'Verdict - ውሳኔ • Murtii',
    'Sentence - ፍርድ • Adabbii',
    'Contract - ውል • Waliigaltee',
    'Agreement - ስምምነት • Walii Galama',
    'Property Rights - የንብረት መብቶች • Mirga Qabeenya',
    'Land Law - የመሬት ህግ • Seera Lafa',
    'Tax Law - የግብር ህግ • Seera Gibiraa',
    'Labor Rights - የሥራ መብቶች • Mirga Hojjetaa',
    'Consumer Protection - የሸማቾች ጥበቃ • Eegumsa Fayyadamtootaa',
    'Environmental Law - የአካባቢ ህግ • Seera Naannoo',
    'Intellectual Property - የአዕምሮ ንብረት • Qabeenya Sammuu',
    'Business Law - የንግድ ህግ • Seera Daldaalaa',
    'Banking Law - የባንክ ህግ • Seera Baankii',
    'Insurance Law - የኢንሹራንስ ህግ • Seera Inshuraansii',
    'Traffic Regulations - የትራፊክ ደንብ • Danbii Tiraafikaa',
    'Immigration Law - የስደት ህግ • Seera Godaansaa',
    'Citizenship - ዜግነት • Lammummaa',
    'Justice for All - ለሁሉም ፍትህ • Haqaaf Hundaaf',
    'Rule of Law - የህግ ሥርዓት • Bulchiinsa Seeraa',
    'Legal Aid - የህግ ድጋፍ • Deeggarsa Seeraa',
    'Public Prosecutor - የመንግስት ጠበቃ • Abbaa Himataa Mootummaa',
    'Defense Attorney - የተከላካይ ጠበቃ • Lallabaa Ittigiiftuu',
    'Legal Procedure - የህግ ሂደት • Adeemsa Seeraa',
    'Due Process - ተገቢው ሂደት • Adeemsa Sirrii',
    'Presumption of Innocence - ንፁህነትን መገመት • Qabxii Qulqullinaa',
    'Burden of Proof - የማስረጃ ሸክም • Baati Ragaa',
    'Beyond Reasonable Doubt - ከተገቢ ጥርጣሬ በላይ • Olii Shakkii Sirrii',
    'Bill of Rights - የመብቶች ቻርተር • Heera Mirgootaa',
    'Amendment - ማሻሻያ • Fooyya\'iinsa',
    'Legislation - ሕግ አውጪነት • Baafata Seeraa',
    'Parliament - ፓርላማ • Paarlaamaa',
    'Executive Branch - አስፈጻሚ አካል • Qaama Raawwii',
    'Judicial Branch - ፍርድ አካል • Qaama Murtiilee',
    'Separation of Powers - የሥልጣን ክፍፍል • Addaan Baasi Aangoo',
    'Checks and Balances - መቆጣጠሪያና መመጠኛ • To\'annoo fi Madaalii'
];

// Initialize animated background
function initAnimatedBackground() {
    const bgElement = document.getElementById('animatedBg');
    if (!bgElement) return;
    
    let content = '';
    // Shuffle and repeat content for variety
    const shuffled = [...legalContent].sort(() => Math.random() - 0.5);
    for (let i = 0; i < 50; i++) {
        const randomText = shuffled[i % shuffled.length];
        content += randomText + ' • ';
    }
    // Duplicate content for seamless scrolling
    bgElement.innerHTML = content + content;
}

// Initialize on load
window.addEventListener('DOMContentLoaded', function() {
    initAnimatedBackground();
});

// Initialize Web Speech API
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'am-ET';

    recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        document.getElementById('searchInput').value = transcript;
        stopVoiceSearch();
        setTimeout(() => performSearch(), 500);
    };

    recognition.onerror = function(event) {
        console.log('Speech recognition error:', event.error);
        stopVoiceSearch();
        simulateVoiceSearch();
    };

    recognition.onend = function() {
        stopVoiceSearch();
    };
}

// Update time
function updateTime() {
    const now = new Date();
    document.getElementById('time').textContent = now.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit', hour12: false});
}
setInterval(updateTime, 1000);
updateTime();

// Theme toggle with animation
function toggleTheme() {
    const themeToggle = document.querySelector('.theme-toggle');
    themeToggle.classList.add('rotating');
    
    setTimeout(() => {
        isDarkTheme = !isDarkTheme;
        document.body.setAttribute('data-theme', isDarkTheme ? 'dark' : 'light');
        document.getElementById('themeIcon').textContent = isDarkTheme ? '☀️' : '🌙';
        themeToggle.classList.remove('rotating');
    }, 250);
}

// Language dropdown toggle
function toggleLangDropdown() {
    const dropdown = document.getElementById('langDropdown');
    const codeDropdown = document.getElementById('codeDropdown');
    dropdown.classList.toggle('open');
    if (codeDropdown) codeDropdown.classList.remove('open');
}

// Code dropdown toggle
function toggleCodeDropdown() {
    const dropdown = document.getElementById('codeDropdown');
    const langDropdown = document.getElementById('langDropdown');
    dropdown.classList.toggle('open');
    if (langDropdown) langDropdown.classList.remove('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const langDropdown = document.getElementById('langDropdown');
    const codeDropdown = document.getElementById('codeDropdown');
    
    if (langDropdown && !langDropdown.contains(event.target)) {
        langDropdown.classList.remove('open');
    }
    if (codeDropdown && !codeDropdown.contains(event.target)) {
        codeDropdown.classList.remove('open');
    }
});

// Language switching with dropdown
function setLanguage(lang, displayText) {
    currentLang = lang;
    
    // Update selected display
    document.getElementById('selectedLang').textContent = displayText;
    
    // Update active state
    document.querySelectorAll('.lang-option').forEach(opt => opt.classList.remove('active'));
    event.target.classList.add('active');
    
    // Close dropdown
    document.getElementById('langDropdown').classList.remove('open');
    
    // Update all translated elements
    document.querySelectorAll('[data-lang]').forEach(element => {
        const key = element.getAttribute('data-lang');
        if (translations[lang] && translations[lang][key]) {
            element.textContent = translations[lang][key];
        }
    });
    
    // Update search placeholder based on language
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        const placeholders = {
            am: 'የህግ ጥያቄ ይፈልጉ...',
            en: 'Search legal questions...',
            ti: 'ሕጋዊ ሕቶታት ደሊ...',
            om: 'Gaaffii seeraa barbaadi...'
        };
        searchInput.placeholder = placeholders[lang] || placeholders.am;
    }
    
    // Update speech recognition language
    if (recognition) {
        const langCodes = { am: 'am-ET', en: 'en-US', ti: 'ti-ET', om: 'om-ET' };
        recognition.lang = langCodes[lang] || 'am-ET';
    }
}

// Voice search
function startVoiceSearch() {
    if (!isListening) {
        isListening = true;
        document.getElementById('voiceBtn').classList.add('listening');
        document.getElementById('voiceBtnSmall').classList.add('listening');
        document.getElementById('voiceStatus').classList.add('active');
        
        if (recognition) {
            try {
                recognition.start();
            } catch (error) {
                simulateVoiceSearch();
            }
        } else {
            simulateVoiceSearch();
        }
    } else {
        stopVoiceSearch();
    }
}

function simulateVoiceSearch() {
    setTimeout(() => {
        const queries = {
            am: 'የጋብቻ ህግ ምን ይላል?',
            en: 'What does marriage law say?',
            ti: 'ሕጊ ምርዓው እንታይ ይብል?',
            om: 'Seerri fuudhaa fi heerumaa maal jedha?'
        };
        document.getElementById('searchInput').value = queries[currentLang];
        stopVoiceSearch();
        performSearch();
    }, 2000);
}

function stopVoiceSearch() {
    isListening = false;
    document.getElementById('voiceBtn').classList.remove('listening');
    document.getElementById('voiceBtnSmall').classList.remove('listening');
    document.getElementById('voiceStatus').classList.remove('active');
    if (recognition) {
        try { recognition.stop(); } catch (error) {}
    }
}

// Search functionality
function handleSearch(event) {
    if (event.key === 'Enter') performSearch();
}

function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (query) showSearchResults(query);
}

function showSearchResults(query) {
    const t = translations[currentLang];
    const mainContent = document.getElementById('mainContent');
    
    // Search across all data
    const lawResults = lawsData.filter(law => 
        law.title.toLowerCase().includes(query.toLowerCase()) || 
        law.titleEn.toLowerCase().includes(query.toLowerCase()) ||
        law.category.toLowerCase().includes(query.toLowerCase())
    );
    
    const caseResults = casesData.filter(caseItem => 
        caseItem.title.toLowerCase().includes(query.toLowerCase()) || 
        caseItem.titleEn.toLowerCase().includes(query.toLowerCase())
    );
    
    const lawyerResults = lawyersData.filter(lawyer => 
        lawyer.name.toLowerCase().includes(query.toLowerCase()) || 
        lawyer.nameEn.toLowerCase().includes(query.toLowerCase()) ||
        lawyer.specialty.toLowerCase().includes(query.toLowerCase())
    );
    
    mainContent.innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">${t.search_results}</h3>
            <p style="opacity: 0.9; margin-bottom: 20px;">${t.for_query} "${query}"</p>
            
            ${lawResults.length > 0 ? `
                <h4 style="margin: 20px 0 10px 0;">📖 ${t.menu_laws} (${lawResults.length})</h4>
                <div class="feature-list">
                    ${lawResults.slice(0, 3).map(law => `
                        <div class="feature-item" onclick="showLawDetail(${law.id})">
                            <div class="feature-icon">${law.icon}</div>
                            <div class="feature-text">
                                <div class="feature-title">${currentLang === 'en' ? law.titleEn : law.title}</div>
                                <div class="feature-desc">${law.number}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${caseResults.length > 0 ? `
                <h4 style="margin: 20px 0 10px 0;">⚖️ ${t.menu_cases} (${caseResults.length})</h4>
                <div class="feature-list">
                    ${caseResults.slice(0, 3).map(caseItem => `
                        <div class="feature-item" onclick="showCaseDetail(${caseItem.id})">
                            <div class="feature-icon">${caseItem.icon}</div>
                            <div class="feature-text">
                                <div class="feature-title">${currentLang === 'en' ? caseItem.titleEn : caseItem.title}</div>
                                <div class="feature-desc">${caseItem.caseNo}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${lawyerResults.length > 0 ? `
                <h4 style="margin: 20px 0 10px 0;">👨‍⚖️ ${t.menu_lawyers} (${lawyerResults.length})</h4>
                <div class="feature-list">
                    ${lawyerResults.slice(0, 3).map(lawyer => `
                        <div class="feature-item" onclick="showLawyerDetail(${lawyer.id})">
                            <div class="feature-icon">${lawyer.icon}</div>
                            <div class="feature-text">
                                <div class="feature-title">${currentLang === 'en' ? lawyer.nameEn : lawyer.name}</div>
                                <div class="feature-desc">${currentLang === 'en' ? lawyer.specialtyEn : lawyer.specialty}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
            
            ${lawResults.length === 0 && caseResults.length === 0 && lawyerResults.length === 0 ? `
                <div style="text-align: center; padding: 40px 20px;">
                    <div style="font-size: 48px; margin-bottom: 15px; opacity: 0.5;">🔍</div>
                    <p style="opacity: 0.8;">${t.no_results || 'No results found'}</p>
                    <p style="font-size: 13px; opacity: 0.6; margin-top: 10px;">${t.try_different || 'Try a different search term'}</p>
                </div>
            ` : ''}
            
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="goHome()" class="btn">${t.back_home}</button>
            </div>
        </div>
    `;
    currentView = 'search';
}

// Navigation
function navigateTo(page, element) {
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    element.classList.add('active');
    
    switch(page) {
        case 'home': goHome(); break;
        case 'search': document.getElementById('searchInput').focus(); break;
        case 'saved': showSaved(); break;
        case 'profile': showProfile(); break;
    }
}

function showLaws() {
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">${translations[currentLang].ethiopian_laws}</h3>
            <div class="feature-list">
                <div class="feature-item"><div class="feature-icon">💍</div><div class="feature-text"><div class="feature-title">Marriage Law</div><div class="feature-desc">Law No. 213/2000 • Family Law</div></div></div>
                <div class="feature-item"><div class="feature-icon">🏢</div><div class="feature-text"><div class="feature-title">Commercial Law</div><div class="feature-desc">Law No. 166/1960 • Business Law</div></div></div>
                <div class="feature-item"><div class="feature-icon">⚖️</div><div class="feature-text"><div class="feature-title">Criminal Law</div><div class="feature-desc">Law No. 414/2004 • Criminal Law</div></div></div>
                <div class="feature-item"><div class="feature-icon">👷</div><div class="feature-text"><div class="feature-title">Labor Law</div><div class="feature-desc">Proc. No. 1156/2019 • Labor Rights</div></div></div>
                <div class="feature-item"><div class="feature-icon">🏡</div><div class="feature-text"><div class="feature-title">Land Administration</div><div class="feature-desc">Proc. No. 456/2005 • Property Law</div></div></div>
            </div>
            <div style="text-align: center; margin-top: 20px;"><button onclick="goHome()" class="btn">${translations[currentLang].back_home}</button></div>
        </div>
    `;
}

function showCases() {
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">${translations[currentLang].legal_cases}</h3>
            <div class="feature-list">
                <div class="feature-item"><div class="feature-icon">🏠</div><div class="feature-text"><div class="feature-title">Property Dispute</div><div class="feature-desc">Case #12345 • July 15, 2024</div><div style="font-size: 11px; color: #FFD700;">● In Progress</div></div></div>
                <div class="feature-item"><div class="feature-icon">📋</div><div class="feature-text"><div class="feature-title">Employment Contract</div><div class="feature-desc">Case #12346 • June 28, 2024</div><div style="font-size: 11px; color: #90EE90;">● Closed</div></div></div>
                <div class="feature-item"><div class="feature-icon">🚗</div><div class="feature-text"><div class="feature-title">Traffic Accident</div><div class="feature-desc">Case #12347 • July 2, 2024</div><div style="font-size: 11px; color: #FFD700;">● In Progress</div></div></div>
            </div>
            <div style="text-align: center; margin-top: 20px;"><button onclick="goHome()" class="btn">${translations[currentLang].back_home}</button></div>
        </div>
    `;
}

function showLawyers() {
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">${translations[currentLang].expert_lawyers}</h3>
            <div class="feature-list">
                <div class="feature-item"><div class="feature-icon">👨‍⚖️</div><div class="feature-text"><div class="feature-title">Att. Abebe Tesema</div><div class="feature-desc">Criminal Law Specialist</div><div style="font-size: 11px;">⭐⭐⭐⭐⭐ • 15 years</div></div></div>
                <div class="feature-item"><div class="feature-icon">👩‍⚖️</div><div class="feature-text"><div class="feature-title">Att. Sara Gebru</div><div class="feature-desc">Family Law Expert</div><div style="font-size: 11px;">⭐⭐⭐⭐⭐ • 12 years</div></div></div>
                <div class="feature-item"><div class="feature-icon">👨‍💼</div><div class="feature-text"><div class="feature-title">Att. Mesfin Hailu</div><div class="feature-desc">Corporate Law Advisor</div><div style="font-size: 11px;">⭐⭐⭐⭐ • 20 years</div></div></div>
            </div>
            <div style="text-align: center; margin-top: 20px;"><button onclick="goHome()" class="btn">${translations[currentLang].back_home}</button></div>
        </div>
    `;
}

function showDocuments() {
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">${translations[currentLang].legal_documents}</h3>
            <div class="feature-list">
                <div class="feature-item" onclick="alert('📥 Downloading...')"><div class="feature-icon">📄</div><div class="feature-text"><div class="feature-title">Contract Agreement</div><div class="feature-desc">PDF • 245 KB • July 10, 2024</div></div><div style="font-size: 20px;">⬇️</div></div>
                <div class="feature-item" onclick="alert('📥 Downloading...')"><div class="feature-icon">📝</div><div class="feature-text"><div class="feature-title">Court Application</div><div class="feature-desc">Word • 128 KB • July 8, 2024</div></div><div style="font-size: 20px;">⬇️</div></div>
                <div class="feature-item" onclick="alert('📥 Downloading...')"><div class="feature-icon">✍️</div><div class="feature-text"><div class="feature-title">Power of Attorney</div><div class="feature-desc">PDF • 186 KB • June 25, 2024</div></div><div style="font-size: 20px;">⬇️</div></div>
            </div>
            <div style="text-align: center; margin-top: 20px;"><button onclick="goHome()" class="btn">${translations[currentLang].back_home}</button></div>
        </div>
    `;
}

function showSaved() {
    const t = translations[currentLang];
    
    // Get all saved items
    const savedLaws = savedItems.laws.map(id => lawsData.find(l => l.id === id)).filter(Boolean);
    const savedCases = savedItems.cases.map(id => casesData.find(c => c.id === id)).filter(Boolean);
    const savedLawyers = savedItems.lawyers.map(id => lawyersData.find(l => l.id === id)).filter(Boolean);
    const savedDocs = savedItems.documents.map(id => documentsData.find(d => d.id === id)).filter(Boolean);
    
    const allSaved = [
        ...savedLaws.map(item => ({ type: 'law', data: item })),
        ...savedCases.map(item => ({ type: 'case', data: item })),
        ...savedLawyers.map(item => ({ type: 'lawyer', data: item })),
        ...savedDocs.map(item => ({ type: 'document', data: item }))
    ];
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">❤️ ${t.saved_items || 'Saved Items'}</h3>
            ${allSaved.length === 0 ? `
                <div style="text-align: center; padding: 40px 20px;">
                    <div style="font-size: 48px; margin-bottom: 15px; opacity: 0.5;">📭</div>
                    <p style="opacity: 0.8;">${t.no_saved_items || 'No saved items yet'}</p>
                    <p style="font-size: 13px; opacity: 0.6; margin-top: 10px;">${t.save_tip || 'Save laws, cases, lawyers, and documents to access them quickly'}</p>
                </div>
            ` : `
                <div class="feature-list">
                    ${allSaved.map(item => {
                        const icon = item.type === 'law' ? '📖' : item.type === 'case' ? '⚖️' : item.type === 'lawyer' ? '👨‍⚖️' : '📝';
                        const title = item.type === 'lawyer' ? (currentLang === 'en' ? item.data.nameEn : item.data.name) : 
                                     (currentLang === 'en' ? item.data.titleEn : item.data.title);
                        const onClick = item.type === 'law' ? `showLawDetail(${item.data.id})` :
                                       item.type === 'case' ? `showCaseDetail(${item.data.id})` :
                                       item.type === 'lawyer' ? `showLawyerDetail(${item.data.id})` :
                                       `showDocumentDetail(${item.data.id})`;
                        return `
                            <div class="feature-item" onclick="${onClick}">
                                <div class="feature-icon">${icon}</div>
                                <div class="feature-text">
                                    <div class="feature-title">${title}</div>
                                    <div class="feature-desc">${t.saved} ${item.type}</div>
                                </div>
                                <div style="font-size: 20px;" onclick="event.stopPropagation(); removeFromSaved('${item.type}', ${item.data.id})">🗑️</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `}
            <div style="text-align: center; margin-top: 20px;">
                ${allSaved.length > 0 ? `<button onclick="clearAllSaved()" class="btn" style="margin-right: 10px; background: rgba(244,67,54,0.6);">🗑️ ${t.clear_all || 'Clear All'}</button>` : ''}
                <button onclick="goHome()" class="btn">${t.back_home}</button>
            </div>
        </div>
    `;
}

function removeFromSaved(type, id) {
    const key = type + 's';
    const index = savedItems[key].indexOf(id);
    if (index > -1) {
        savedItems[key].splice(index, 1);
        localStorage.setItem('savedItems', JSON.stringify(savedItems));
        showSaved(); // Refresh the view
    }
}

function clearAllSaved() {
    if (confirm('⚠️ Are you sure you want to clear all saved items?')) {
        savedItems = { laws: [], cases: [], lawyers: [], documents: [] };
        localStorage.setItem('savedItems', JSON.stringify(savedItems));
        showSaved();
    }
}

function showProfile() {
    const t = translations[currentLang];
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="width: 80px; height: 80px; background: rgba(255,255,255,0.3); border-radius: 50%; margin: 0 auto 15px; display: flex; align-items: center; justify-content: center; font-size: 36px;">👤</div>
                <h3 style="font-size: 20px; margin-bottom: 5px;">${t.profile_title}</h3>
                <p style="opacity: 0.8; font-size: 14px;">user@example.com</p>
            </div>
            <div class="feature-list">
                <div class="feature-item" onclick="showSettings()"><div class="feature-icon">⚙️</div><div class="feature-text"><div class="feature-title">${t.settings || 'Settings'}</div><div class="feature-desc">${t.app_customization || 'App customization'}</div></div></div>
                <div class="feature-item" onclick="showNotifications()"><div class="feature-icon">🔔</div><div class="feature-text"><div class="feature-title">${t.notifications || 'Notifications'}</div><div class="feature-desc">${t.notification_prefs || 'Notification preferences'}</div></div></div>
                <div class="feature-item" onclick="showLanguageSettings()"><div class="feature-icon">🌐</div><div class="feature-text"><div class="feature-title">${t.language || 'Language'}</div><div class="feature-desc">${getCurrentLanguageName()}</div></div></div>
                <div class="feature-item" onclick="showHelpSupport()"><div class="feature-icon">❓</div><div class="feature-text"><div class="feature-title">${t.help_support || 'Help & Support'}</div><div class="feature-desc">${t.help_center || 'Help center'}</div></div></div>
                <div class="feature-item" onclick="showAbout()"><div class="feature-icon">ℹ️</div><div class="feature-text"><div class="feature-title">${t.about || 'About Mizan'}</div><div class="feature-desc">Version 1.0.0</div></div></div>
            </div>
        </div>
    `;
}

function getCurrentLanguageName() {
    const names = { am: 'አማርኛ (Default)', en: 'English', ti: 'ትግርኛ', om: 'Oromiffa' };
    return names[currentLang] || 'አማርኛ';
}

function showSettings() {
    const t = translations[currentLang];
    const settings = getSettings();
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">⚙️ ${t.settings || 'Settings'}</h3>
            <div style="margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.dark_mode || 'Dark Mode'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.dark_mode_desc || 'Switch to dark theme'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${isDarkTheme ? 'checked' : ''} onchange="toggleTheme()">
                        <span class="slider"></span>
                    </label>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.voice_search || 'Voice Search'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.voice_search_desc || 'Enable voice commands'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${settings.voiceEnabled ? 'checked' : ''} onchange="toggleSetting('voiceEnabled')">
                        <span class="slider"></span>
                    </label>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.animations || 'Animations'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.animations_desc || 'Enable UI animations'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${settings.animationsEnabled ? 'checked' : ''} onchange="toggleSetting('animationsEnabled')">
                        <span class="slider"></span>
                    </label>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.auto_save || 'Auto-Save'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.auto_save_desc || 'Automatically save searches'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${settings.autoSave ? 'checked' : ''} onchange="toggleSetting('autoSave')">
                        <span class="slider"></span>
                    </label>
                </div>
            </div>
            
            <div style="text-align: center;">
                <button onclick="resetSettings()" class="btn" style="margin-right: 10px; background: rgba(244,67,54,0.6);">🔄 ${t.reset || 'Reset Settings'}</button>
                <button onclick="showProfile()" class="btn">${t.back}</button>
            </div>
        </div>
        
        <style>
            .switch { position: relative; display: inline-block; width: 50px; height: 26px; }
            .switch input { opacity: 0; width: 0; height: 0; }
            .slider {
                position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
                background-color: rgba(255,255,255,0.3); transition: .4s; border-radius: 26px;
            }
            .slider:before {
                position: absolute; content: ""; height: 18px; width: 18px; left: 4px; bottom: 4px;
                background-color: white; transition: .4s; border-radius: 50%;
            }
            input:checked + .slider { background-color: rgba(76,175,80,0.8); }
            input:checked + .slider:before { transform: translateX(24px); }
        </style>
    `;
}

function showNotifications() {
    const t = translations[currentLang];
    const notifications = getNotifications();
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">🔔 ${t.notifications || 'Notifications'}</h3>
            
            <div style="margin-bottom: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.push_notifications || 'Push Notifications'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.push_desc || 'Receive push notifications'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${notifications.push ? 'checked' : ''} onchange="toggleNotification('push')">
                        <span class="slider"></span>
                    </label>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.case_updates || 'Case Updates'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.case_updates_desc || 'Get updates on saved cases'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${notifications.caseUpdates ? 'checked' : ''} onchange="toggleNotification('caseUpdates')">
                        <span class="slider"></span>
                    </label>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.new_laws || 'New Laws'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.new_laws_desc || 'Notify about new legislation'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${notifications.newLaws ? 'checked' : ''} onchange="toggleNotification('newLaws')">
                        <span class="slider"></span>
                    </label>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 15px; margin-bottom: 10px;">
                    <div>
                        <div style="font-weight: 600; margin-bottom: 3px;">${t.email_notifications || 'Email Notifications'}</div>
                        <div style="font-size: 12px; opacity: 0.8;">${t.email_desc || 'Receive email updates'}</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" ${notifications.email ? 'checked' : ''} onchange="toggleNotification('email')">
                        <span class="slider"></span>
                    </label>
                </div>
            </div>
            
            <div style="background: rgba(33,150,243,0.3); padding: 15px; border-radius: 15px; margin-bottom: 15px;">
                <p style="font-size: 13px; line-height: 1.6;">
                    💡 ${t.notification_tip || 'You have'} ${Object.values(notifications).filter(v => v).length} ${t.active_notifications || 'active notifications'}
                </p>
            </div>
            
            <div style="text-align: center;">
                <button onclick="clearAllNotifications()" class="btn" style="margin-right: 10px;">🗑️ ${t.clear_all || 'Clear All'}</button>
                <button onclick="showProfile()" class="btn">${t.back}</button>
            </div>
        </div>
        
        <style>
            .switch { position: relative; display: inline-block; width: 50px; height: 26px; }
            .switch input { opacity: 0; width: 0; height: 0; }
            .slider {
                position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
                background-color: rgba(255,255,255,0.3); transition: .4s; border-radius: 26px;
            }
            .slider:before {
                position: absolute; content: ""; height: 18px; width: 18px; left: 4px; bottom: 4px;
                background-color: white; transition: .4s; border-radius: 50%;
            }
            input:checked + .slider { background-color: rgba(76,175,80,0.8); }
            input:checked + .slider:before { transform: translateX(24px); }
        </style>
    `;
}

function showLanguageSettings() {
    const t = translations[currentLang];
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">🌐 ${t.language || 'Language Settings'}</h3>
            <p style="margin-bottom: 20px; opacity: 0.9;">${t.select_language || 'Select your preferred language'}</p>
            
            <div class="feature-list">
                <div class="feature-item ${currentLang === 'am' ? 'active-lang' : ''}" onclick="setLanguageFromSettings('am', '🇪🇹 አማርኛ')">
                    <div class="feature-icon">🇪🇹</div>
                    <div class="feature-text">
                        <div class="feature-title">አማርኛ (Amharic)</div>
                        <div class="feature-desc">Default language</div>
                    </div>
                    ${currentLang === 'am' ? '<div style="font-size: 20px;">✓</div>' : ''}
                </div>
                
                <div class="feature-item ${currentLang === 'en' ? 'active-lang' : ''}" onclick="setLanguageFromSettings('en', '🇬🇧 English')">
                    <div class="feature-icon">🇬🇧</div>
                    <div class="feature-text">
                        <div class="feature-title">English</div>
                        <div class="feature-desc">International language</div>
                    </div>
                    ${currentLang === 'en' ? '<div style="font-size: 20px;">✓</div>' : ''}
                </div>
                
                <div class="feature-item ${currentLang === 'ti' ? 'active-lang' : ''}" onclick="setLanguageFromSettings('ti', '🇪🇷 ትግርኛ')">
                    <div class="feature-icon">🇪🇷</div>
                    <div class="feature-text">
                        <div class="feature-title">ትግርኛ (Tigrinya)</div>
                        <div class="feature-desc">Tigray regional language</div>
                    </div>
                    ${currentLang === 'ti' ? '<div style="font-size: 20px;">✓</div>' : ''}
                </div>
                
                <div class="feature-item ${currentLang === 'om' ? 'active-lang' : ''}" onclick="setLanguageFromSettings('om', '🇪🇹 Oromiffa')">
                    <div class="feature-icon">🇪🇹</div>
                    <div class="feature-text">
                        <div class="feature-title">Oromiffa (Oromo)</div>
                        <div class="feature-desc">Oromia regional language</div>
                    </div>
                    ${currentLang === 'om' ? '<div style="font-size: 20px;">✓</div>' : ''}
                </div>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="showProfile()" class="btn">${t.back}</button>
            </div>
        </div>
        
        <style>
            .active-lang { background: rgba(76,175,80,0.3) !important; border: 1px solid rgba(76,175,80,0.6) !important; }
        </style>
    `;
}

function showHelpSupport() {
    const t = translations[currentLang];
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">❓ ${t.help_support || 'Help & Support'}</h3>
            
            <div class="feature-list">
                <div class="feature-item" onclick="alert('📖 Opening FAQ...')">
                    <div class="feature-icon">📖</div>
                    <div class="feature-text">
                        <div class="feature-title">${t.faq || 'FAQ'}</div>
                        <div class="feature-desc">${t.faq_desc || 'Frequently asked questions'}</div>
                    </div>
                </div>
                
                <div class="feature-item" onclick="contactSupport()">
                    <div class="feature-icon">📧</div>
                    <div class="feature-text">
                        <div class="feature-title">${t.contact_support || 'Contact Support'}</div>
                        <div class="feature-desc">${t.contact_desc || 'Email: support@mizan.et'}</div>
                    </div>
                </div>
                
                <div class="feature-item" onclick="alert('📱 Phone: +251-911-000000')">
                    <div class="feature-icon">📱</div>
                    <div class="feature-text">
                        <div class="feature-title">${t.phone_support || 'Phone Support'}</div>
                        <div class="feature-desc">+251-911-000000</div>
                    </div>
                </div>
                
                <div class="feature-item" onclick="alert('💬 Opening live chat...')">
                    <div class="feature-icon">💬</div>
                    <div class="feature-text">
                        <div class="feature-title">${t.live_chat || 'Live Chat'}</div>
                        <div class="feature-desc">${t.chat_desc || 'Chat with our team'}</div>
                    </div>
                </div>
                
                <div class="feature-item" onclick="alert('📚 Opening user guide...')">
                    <div class="feature-icon">📚</div>
                    <div class="feature-text">
                        <div class="feature-title">${t.user_guide || 'User Guide'}</div>
                        <div class="feature-desc">${t.guide_desc || 'Complete app documentation'}</div>
                    </div>
                </div>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="showProfile()" class="btn">${t.back}</button>
            </div>
        </div>
    `;
}

function showAbout() {
    const t = translations[currentLang];
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="font-size: 64px; margin-bottom: 10px;">⚖️</div>
                <h3 style="font-size: 24px; margin-bottom: 5px;">ሚዛን (Mizan)</h3>
                <p style="opacity: 0.8; font-size: 14px;">Version 1.0.0</p>
            </div>
            
            <div style="line-height: 1.8; opacity: 0.95; margin-bottom: 20px;">
                <p style="margin-bottom: 15px;">
                    ${t.about_desc || 'Mizan is an AI-powered Ethiopian Legal Assistant designed to make legal information accessible to everyone in Ethiopia.'}
                </p>
                
                <p style="margin-bottom: 15px;">
                    <strong>${t.features || 'Features'}:</strong><br>
                    • ${t.feature_ai || 'AI Legal Advice'}<br>
                    • ${t.feature_voice || 'Voice Search'}<br>
                    • ${t.feature_library || 'Legal Library'}<br>
                    • 4 ${t.languages || 'Languages'} Support<br>
                    • ${t.dark_mode || 'Dark Mode'}
                </p>
                
                <p style="margin-bottom: 15px;">
                    <strong>${t.developed_by || 'Developed by'}:</strong><br>
                    Ethiopian Legal Tech Initiative
                </p>
                
                <p style="margin-bottom: 10px;">
                    <strong>${t.copyright || '© 2024 Mizan. All rights reserved.'}</strong>
                </p>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px;">
                <button onclick="alert('📄 Opening privacy policy...')" class="btn">📄 ${t.privacy || 'Privacy'}</button>
                <button onclick="alert('📜 Opening terms of service...')" class="btn">📜 ${t.terms || 'Terms'}</button>
            </div>
            
            <div style="text-align: center;">
                <button onclick="showProfile()" class="btn">${t.back}</button>
            </div>
        </div>
    `;
}

// Settings state management
let userSettings = {
    voiceEnabled: true,
    animationsEnabled: true,
    autoSave: true
};

let notificationSettings = {
    push: true,
    caseUpdates: true,
    newLaws: true,
    email: false
};

function getSettings() {
    return userSettings;
}

function getNotifications() {
    return notificationSettings;
}

function toggleSetting(setting) {
    userSettings[setting] = !userSettings[setting];
    localStorage.setItem('userSettings', JSON.stringify(userSettings));
    alert(`✅ ${setting} ${userSettings[setting] ? 'enabled' : 'disabled'}`);
}

function toggleNotification(notif) {
    notificationSettings[notif] = !notificationSettings[notif];
    localStorage.setItem('notificationSettings', JSON.stringify(notificationSettings));
}

function resetSettings() {
    if (confirm('⚠️ Reset all settings to default?')) {
        userSettings = { voiceEnabled: true, animationsEnabled: true, autoSave: true };
        localStorage.setItem('userSettings', JSON.stringify(userSettings));
        showSettings();
        alert('✅ Settings reset successfully!');
    }
}

function clearAllNotifications() {
    if (confirm('⚠️ Disable all notifications?')) {
        notificationSettings = { push: false, caseUpdates: false, newLaws: false, email: false };
        localStorage.setItem('notificationSettings', JSON.stringify(notificationSettings));
        showNotifications();
        alert('✅ All notifications disabled!');
    }
}

function setLanguageFromSettings(lang, displayText) {
    setLanguage(lang, displayText);
    setTimeout(() => showLanguageSettings(), 100);
}

function contactSupport() {
    const message = prompt('📧 Enter your message:');
    if (message) {
        alert(`✅ Message sent!\n\nYour support ticket has been created. We'll respond within 24 hours.\n\nReference: TKT-${Math.floor(Math.random() * 100000)}`);
    }
}

// AI Advice Feature
function showAIAdvice() {
    const t = translations[currentLang];
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">🎯 ${t.feature_ai || 'AI Legal Advice'}</h3>
            <p style="margin-bottom: 20px; opacity: 0.9;">${t.ai_desc || 'Get instant AI-powered legal advice in multiple languages'}</p>
            
            <div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 15px; margin-bottom: 20px;">
                <div style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 8px; font-weight: 600;">${t.your_question || 'Your Legal Question'}:</label>
                    <textarea id="aiQuestion" style="width: 100%; padding: 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.3); background: rgba(255,255,255,0.1); color: white; font-family: 'Noto Sans Ethiopic', sans-serif; resize: vertical; min-height: 100px;" placeholder="${t.ai_placeholder || 'Type your legal question here...'}"></textarea>
                </div>
                
                <div style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 8px; font-weight: 600;">${t.select_category || 'Select Category'}:</label>
                    <select id="aiCategory" style="width: 100%; padding: 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.3); background: rgba(255,255,255,0.1); color: white; font-family: 'Noto Sans Ethiopic', sans-serif;">
                        <option value="general">${t.general || 'General'}</option>
                        <option value="family">${t.family_law || 'Family Law'}</option>
                        <option value="criminal">${t.criminal_law || 'Criminal Law'}</option>
                        <option value="commercial">${t.commercial_law || 'Commercial Law'}</option>
                        <option value="labor">${t.labor_law || 'Labor Law'}</option>
                        <option value="property">${t.property_law || 'Property Law'}</option>
                        <option value="tax">${t.tax_law || 'Tax Law'}</option>
                    </select>
                </div>
                
                <button onclick="getAIAdvice()" class="btn" style="width: 100%; background: rgba(76,175,80,0.6); padding: 15px;">
                    🤖 ${t.get_advice || 'Get AI Advice'}
                </button>
            </div>
            
            <div id="aiResponse" style="display: none; background: rgba(33,150,243,0.3); padding: 20px; border-radius: 15px; margin-bottom: 20px;">
                <h4 style="margin-bottom: 10px;">💡 ${t.ai_response || 'AI Response'}:</h4>
                <div id="aiResponseText" style="line-height: 1.8;"></div>
            </div>
            
            <div style="background: rgba(255,193,7,0.3); padding: 15px; border-radius: 15px; margin-bottom: 20px;">
                <p style="font-size: 13px; line-height: 1.6;">
                    ⚠️ ${t.ai_disclaimer || 'AI advice is for informational purposes only. For official legal counsel, please consult a licensed attorney.'}
                </p>
            </div>
            
            <div style="text-align: center;">
                <button onclick="goHome()" class="btn">${t.back_home}</button>
            </div>
        </div>
    `;
}

function getAIAdvice() {
    const question = document.getElementById('aiQuestion').value.trim();
    const category = document.getElementById('aiCategory').value;
    const t = translations[currentLang];
    
    if (!question) {
        alert('⚠️ ' + (t.please_enter_question || 'Please enter your question'));
        return;
    }
    
    // Show loading
    const responseDiv = document.getElementById('aiResponse');
    const responseText = document.getElementById('aiResponseText');
    responseDiv.style.display = 'block';
    responseText.innerHTML = '⏳ ' + (t.analyzing || 'Analyzing your question...');
    
    // Simulate AI processing
    setTimeout(() => {
        const responses = {
            am: {
                family: 'በኢትዮጵያ የቤተሰብ ህግ መሰረት፣ ጋብቻ በሁለት ሰዎች መካከል በነፃ ፈቃድ የሚደረግ ህጋዊ ውል ነው። ሁለቱም ወገኖች እኩል መብቶች እና ግዴታዎች አሏቸው። ለተጨማሪ ዝርዝር መረጃ የቤተሰብ ህግ ባለሙያን ማማከር ይመከራል።',
                criminal: 'በወንጀል ህግ መሰረት፣ ተከሳሹ ንፁህ ነው የሚል ግምት አለ። የመንግስት አቃቤ ህግ ወንጀሉን ከተገቢ ጥርጣሬ በላይ ማስረደት አለበት। ተከሳሹ የመከላከያ ጠበቃ የማግኘት መብት አለው።',
                commercial: 'የንግድ ውል በሁለት ወይም ከዚያ በላይ ወገኖች መካከል ህጋዊ ስምምነት ሲሆን በጽሁፍ መደረግ አለበት። ውሉ ዓላማውን፣ ግዴታዎችን፣ እና የክፍያ ውሎችን በግልጽ ማመልከት አለበት።',
                labor: 'በሥራ ህግ መሰረት፣ ሠራተኛው ደህንነቱ የተጠበቀ የስራ አካባቢ፣ ተገቢ ደመወዝ፣ እና የስራ ሰዓት ገደብ የማግኘት መብት አለው። ያለ ቅድመ ማስጠንቀቂያ ከስራ መባረር የለበትም።',
                property: 'የንብረት መብት በኢትዮጵያ ህገ መንግስት የተጠበቀ ነው። የመሬት ይዞታ ደብተር እና ህጋዊ ሰነዶች ይዞታን ለማረጋገጥ አስፈላጊ ናቸው። በንብረት ክርክር ላይ የመሬት አስተዳደር ቤት የመወሰን ስልጣን አለው።',
                tax: 'ታክስ ከደመወዝ፣ ንግድ፣ እና የንብረት ገቢ ላይ የሚከፈል የመንግስት ገቢ ነው። ታክስ በወቅቱ መክፈል የሁሉም ዜጋ ህጋዊ ግዴታ ነው። ታክስ ያለመክፈል የወንጀል እና የገንዘብ ቅጣት ያስከትላል።',
                general: 'ጥያቄዎ በመሰረታዊ የህግ መርሆች ላይ ነው። በኢትዮጵያ ሁሉም ዜጎች በህግ ፊት እኩል ናቸው። ማንኛውም ሰው ፍትሃዊ የፍርድ ሂደት እና የህግ ምክር የማግኘት መብት አለው። ለተወሰነ መረጃ የህግ ባለሙያን ማማከር ይመከራል።'
            },
            en: {
                family: 'Under Ethiopian Family Law, marriage is a legal contract between two persons made with free consent. Both parties have equal rights and obligations. For detailed information, it is recommended to consult a family law expert.',
                criminal: 'Under criminal law, there is a presumption of innocence for the accused. The prosecution must prove the crime beyond reasonable doubt. The accused has the right to defense counsel.',
                commercial: 'A commercial contract is a legal agreement between two or more parties and must be in writing. The contract must clearly state its purpose, obligations, and payment terms.',
                labor: 'Under labor law, employees have the right to a safe work environment, fair wages, and limited working hours. Termination without prior warning is prohibited.',
                property: 'Property rights are protected under the Ethiopian Constitution. Land holding certificates and legal documents are necessary to verify ownership. Land administration offices have jurisdiction over property disputes.',
                tax: 'Tax is government revenue paid on salary, business, and property income. Paying taxes on time is a legal obligation of all citizens. Failure to pay taxes results in criminal and financial penalties.',
                general: 'Your question relates to fundamental legal principles. In Ethiopia, all citizens are equal before the law. Everyone has the right to fair judicial process and legal counsel. It is recommended to consult a legal professional for specific information.'
            }
        };
        
        const langResponses = responses[currentLang] || responses['am'];
        const response = langResponses[category] || langResponses['general'];
        
        responseText.innerHTML = `
            <p style="margin-bottom: 15px;">${response}</p>
            <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.2);">
                <p style="font-size: 13px; opacity: 0.9;">
                    <strong>${t.recommendation || 'Recommendation'}:</strong><br>
                    ${t.consult_lawyer || 'For official legal advice, please consult with a licensed attorney specialized in'} ${category} ${t.law || 'law'}.
                </p>
            </div>
            <div style="text-align: center; margin-top: 15px;">
                <button onclick="showLawyers()" class="btn" style="background: rgba(76,175,80,0.6);">
                    👨‍⚖️ ${t.find_lawyer || 'Find a Lawyer'}
                </button>
            </div>
        `;
    }, 1500);
}

function goHome() {
    const t = translations[currentLang];
    document.getElementById('mainContent').innerHTML = `
        <div class="menu-grid">
            <div class="menu-item" onclick="showLaws()"><div class="menu-icon">📖</div><div class="menu-label" data-lang="menu_laws">${t.menu_laws}</div></div>
            <div class="menu-item" onclick="showCases()"><div class="menu-icon">⚖️</div><div class="menu-label" data-lang="menu_cases">${t.menu_cases}</div></div>
            <div class="menu-item" onclick="showLawyers()"><div class="menu-icon">👨‍⚖️</div><div class="menu-label" data-lang="menu_lawyers">${t.menu_lawyers}</div></div>
            <div class="menu-item" onclick="showDocuments()"><div class="menu-icon">📝</div><div class="menu-label" data-lang="menu_documents">${t.menu_documents}</div></div>
        </div>
        <div class="glass-card">
            <h3 style="margin-bottom: 15px; font-size: 18px;" data-lang="features_title">${t.features_title}</h3>
            <div class="feature-list">
                <div class="feature-item" onclick="showAIAdvice()"><div class="feature-icon">🎯</div><div class="feature-text"><div class="feature-title" data-lang="feature_ai">${t.feature_ai}</div><div class="feature-desc" data-lang="feature_ai_desc">${t.feature_ai_desc}</div></div></div>
                <div class="feature-item" onclick="startVoiceSearch()"><div class="feature-icon">🗣️</div><div class="feature-text"><div class="feature-title" data-lang="feature_voice">${t.feature_voice}</div><div class="feature-desc" data-lang="feature_voice_desc">${t.feature_voice_desc}</div></div></div>
                <div class="feature-item" onclick="showLaws()"><div class="feature-icon">📚</div><div class="feature-text"><div class="feature-title" data-lang="feature_library">${t.feature_library}</div><div class="feature-desc" data-lang="feature_library_desc">${t.feature_library_desc}</div></div></div>
            </div>
        </div>
        <div class="voice-btn" id="voiceBtn" onclick="startVoiceSearch()"><div class="mic-icon">🎤</div></div>
    `;
}

// Show Ethiopian Code Section
function showCodeSection(codeType) {
    const code = ethiopianCodes[codeType];
    const t = translations[currentLang];
    if (!code) return;
    
    // Close dropdown
    document.getElementById('codeDropdown').classList.remove('open');
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="font-size: 48px; margin-bottom: 10px;">${code.icon}</div>
                <h3 style="font-size: 20px; margin-bottom: 5px;">${currentLang === 'en' ? code.titleEn : code.title}</h3>
                <p style="opacity: 0.8; font-size: 14px;">${code.number}</p>
            </div>
            
            <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 15px; margin-bottom: 20px;">
                <p style="line-height: 1.6;">${code.description}</p>
            </div>
            
            <h4 style="margin-bottom: 15px; font-size: 16px;">?? ${t.sections || 'Sections'}:</h4>
            <div class="feature-list">
                ${code.sections.map((section, index) => `
                    <div class="feature-item" onclick="showCodeDetail('${codeType}', ${index})">
                        <div class="feature-icon">??</div>
                        <div class="feature-text">
                            <div class="feature-title">${section.title}</div>
                            <div class="feature-desc">${section.articles}</div>
                        </div>
                        <div style="font-size: 20px;">?</div>
                    </div>
                `).join('')}
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="goHome()" class="btn">${t.back_home}</button>
            </div>
        </div>
    `;
}

function showCodeDetail(codeType, sectionIndex) {
    const code = ethiopianCodes[codeType];
    const section = code.sections[sectionIndex];
    const t = translations[currentLang];
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">${code.icon} ${section.title}</h3>
            <div style="background: rgba(33,150,243,0.3); padding: 15px; border-radius: 15px; margin-bottom: 15px;">
                <p style="font-weight: 600; margin-bottom: 5px;">${section.articles}</p>
                <p style="font-size: 13px; opacity: 0.9;">${currentLang === 'en' ? code.titleEn : code.title}</p>
            </div>
            
            <div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 15px; margin-bottom: 20px;">
                <p style="line-height: 1.8;">${section.content}</p>
            </div>
            
            <div style="background: rgba(255,193,7,0.3); padding: 15px; border-radius: 15px; margin-bottom: 20px;">
                <p style="font-size: 13px; line-height: 1.6;">
                    ?? <strong>${t.note || 'Note'}:</strong> ${t.code_disclaimer || 'This is a summary. For complete legal text, please refer to official publication or consult a legal professional.'}
                </p>
            </div>
            
            <div style="text-align: center;">
                <button onclick="showRelatedLawyers('${codeType}')" class="btn" style="margin-right: 10px; background: rgba(76,175,80,0.6);">
                    ????? ${t.find_specialist || 'Find Specialist'}
                </button>
                <button onclick="saveItem('code', '${codeType}')" class="btn" style="margin-right: 10px;">
                    ?? ${t.nav_saved}
                </button>
                <button onclick="showCodeSection('${codeType}')" class="btn">${t.back}</button>
            </div>
        </div>
    `;
}

function showRelatedLawyers(codeType) {
    const specialtyMap = {
        criminal: 'Criminal',
        civil: 'Family',
        commercial: 'Corporate',
        family: 'Family',
        labor: 'Labor',
        tax: 'Tax',
        constitution: 'Constitutional'
    };
    
    const specialty = specialtyMap[codeType] || 'General';
    const relatedLawyers = lawyersData.filter(lawyer => 
        lawyer.specialtyEn && lawyer.specialtyEn.includes(specialty)
    );
    
    const t = translations[currentLang];
    
    document.getElementById('mainContent').innerHTML = `
        <div class="glass-card">
            <h3 style="margin-bottom: 15px;">????? ${specialty} ${t.law_specialists || 'Law Specialists'}</h3>
            <div class="feature-list">
                ${(relatedLawyers.length > 0 ? relatedLawyers : lawyersData.slice(0, 3)).map(lawyer => `
                    <div class="feature-item" onclick="showLawyerDetail(${lawyer.id})">
                        <div class="feature-icon">${lawyer.icon}</div>
                        <div class="feature-text">
                            <div class="feature-title">${currentLang === 'en' ? lawyer.nameEn : lawyer.name}</div>
                            <div class="feature-desc">${currentLang === 'en' ? lawyer.specialtyEn : lawyer.specialty}</div>
                            <div style="font-size: 11px; margin-top: 3px;">${lawyer.rating} (${lawyer.ratingNum}) � ${lawyer.experience}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="showLawyers()" class="btn" style="margin-right: 10px;">${t.view_all || 'View All'}</button>
                <button onclick="goHome()" class="btn">${t.back_home}</button>
            </div>
        </div>
    `;
}
// Initialize saved items from localStorage
if (!window.savedItems) {
    window.savedItems = JSON.parse(localStorage.getItem('savedItems')) || { laws: [], cases: [], lawyers: [], documents: [], codes: [] };
}
