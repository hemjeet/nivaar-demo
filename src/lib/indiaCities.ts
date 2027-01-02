export interface IndiaCityEntry {
  name: string;
  state: string;
  isPopular?: boolean;
}

/**
 * Curated, normalized dataset of major cities, district headquarters, and towns
 * across all 28 Indian states and 8 Union Territories.
 */
export const INDIA_CITY_RECORDS: IndiaCityEntry[] = [
  // ── Popular Metros & Major Hubs (pinned first when browsing) ──────────────
  { name: "Delhi", state: "Delhi (NCT)", isPopular: true },
  { name: "Mumbai", state: "Maharashtra", isPopular: true },
  { name: "Bengaluru", state: "Karnataka", isPopular: true },
  { name: "Hyderabad", state: "Telangana", isPopular: true },
  { name: "Chennai", state: "Tamil Nadu", isPopular: true },
  { name: "Kolkata", state: "West Bengal", isPopular: true },
  { name: "Pune", state: "Maharashtra", isPopular: true },
  { name: "Ahmedabad", state: "Gujarat", isPopular: true },
  { name: "Gurugram", state: "Haryana", isPopular: true },
  { name: "Noida", state: "Uttar Pradesh", isPopular: true },
  { name: "Greater Noida", state: "Uttar Pradesh", isPopular: true },
  { name: "Ghaziabad", state: "Uttar Pradesh", isPopular: true },
  { name: "Faridabad", state: "Haryana", isPopular: true },
  { name: "Jaipur", state: "Rajasthan", isPopular: true },
  { name: "Lucknow", state: "Uttar Pradesh", isPopular: true },
  { name: "Chandigarh", state: "Chandigarh", isPopular: true },
  { name: "Kochi", state: "Kerala", isPopular: true },
  { name: "Indore", state: "Madhya Pradesh", isPopular: true },
  { name: "Surat", state: "Gujarat", isPopular: true },
  { name: "Thane", state: "Maharashtra", isPopular: true },
  { name: "Navi Mumbai", state: "Maharashtra", isPopular: true },
  { name: "Nagpur", state: "Maharashtra", isPopular: true },
  { name: "Coimbatore", state: "Tamil Nadu", isPopular: true },
  { name: "Visakhapatnam", state: "Andhra Pradesh", isPopular: true },

  // ── Andhra Pradesh ────────────────────────────────────────────────────────
  { name: "Adoni", state: "Andhra Pradesh" },
  { name: "Amalapuram", state: "Andhra Pradesh" },
  { name: "Anakapalle", state: "Andhra Pradesh" },
  { name: "Anantapur", state: "Andhra Pradesh" },
  { name: "Bhimavaram", state: "Andhra Pradesh" },
  { name: "Chittoor", state: "Andhra Pradesh" },
  { name: "Dharmavaram", state: "Andhra Pradesh" },
  { name: "Eluru", state: "Andhra Pradesh" },
  { name: "Gudivada", state: "Andhra Pradesh" },
  { name: "Guntakal", state: "Andhra Pradesh" },
  { name: "Guntur", state: "Andhra Pradesh" },
  { name: "Hindupur", state: "Andhra Pradesh" },
  { name: "Kadapa", state: "Andhra Pradesh" },
  { name: "Kakinada", state: "Andhra Pradesh" },
  { name: "Kurnool", state: "Andhra Pradesh" },
  { name: "Machilipatnam", state: "Andhra Pradesh" },
  { name: "Madanapalle", state: "Andhra Pradesh" },
  { name: "Nandyal", state: "Andhra Pradesh" },
  { name: "Narasaraopet", state: "Andhra Pradesh" },
  { name: "Nellore", state: "Andhra Pradesh" },
  { name: "Ongole", state: "Andhra Pradesh" },
  { name: "Proddatur", state: "Andhra Pradesh" },
  { name: "Rajahmundry", state: "Andhra Pradesh" },
  { name: "Srikakulam", state: "Andhra Pradesh" },
  { name: "Tadepalligudem", state: "Andhra Pradesh" },
  { name: "Tenali", state: "Andhra Pradesh" },
  { name: "Tirupati", state: "Andhra Pradesh" },
  { name: "Vijayawada", state: "Andhra Pradesh" },
  { name: "Vizianagaram", state: "Andhra Pradesh" },

  // ── Arunachal Pradesh ─────────────────────────────────────────────────────
  { name: "Along", state: "Arunachal Pradesh" },
  { name: "Bomdila", state: "Arunachal Pradesh" },
  { name: "Itanagar", state: "Arunachal Pradesh" },
  { name: "Naharlagun", state: "Arunachal Pradesh" },
  { name: "Pasighat", state: "Arunachal Pradesh" },
  { name: "Tawang", state: "Arunachal Pradesh" },
  { name: "Tezu", state: "Arunachal Pradesh" },
  { name: "Ziro", state: "Arunachal Pradesh" },

  // ── Assam ─────────────────────────────────────────────────────────────────
  { name: "Bongaigaon", state: "Assam" },
  { name: "Dhubri", state: "Assam" },
  { name: "Dibrugarh", state: "Assam" },
  { name: "Diphu", state: "Assam" },
  { name: "Goalpara", state: "Assam" },
  { name: "Golaghat", state: "Assam" },
  { name: "Guwahati", state: "Assam" },
  { name: "Jorhat", state: "Assam" },
  { name: "Karimganj", state: "Assam" },
  { name: "Kokrajhar", state: "Assam" },
  { name: "Lakhimpur", state: "Assam" },
  { name: "Nagaon", state: "Assam" },
  { name: "Nalbari", state: "Assam" },
  { name: "Sibsagar", state: "Assam" },
  { name: "Silchar", state: "Assam" },
  { name: "Tezpur", state: "Assam" },
  { name: "Tinsukia", state: "Assam" },

  // ── Bihar ─────────────────────────────────────────────────────────────────
  { name: "Arrah", state: "Bihar" },
  { name: "Begusarai", state: "Bihar" },
  { name: "Bettiah", state: "Bihar" },
  { name: "Bhagalpur", state: "Bihar" },
  { name: "Bihar Sharif", state: "Bihar" },
  { name: "Buxar", state: "Bihar" },
  { name: "Chapra", state: "Bihar" },
  { name: "Darbhanga", state: "Bihar" },
  { name: "Dehri", state: "Bihar" },
  { name: "Gaya", state: "Bihar" },
  { name: "Hajipur", state: "Bihar" },
  { name: "Jamalpur", state: "Bihar" },
  { name: "Jehanabad", state: "Bihar" },
  { name: "Katihar", state: "Bihar" },
  { name: "Kishanganj", state: "Bihar" },
  { name: "Madhubani", state: "Bihar" },
  { name: "Motihari", state: "Bihar" },
  { name: "Munger", state: "Bihar" },
  { name: "Muzaffarpur", state: "Bihar" },
  { name: "Nawada", state: "Bihar" },
  { name: "Patna", state: "Bihar" },
  { name: "Purnia", state: "Bihar" },
  { name: "Saharsa", state: "Bihar" },
  { name: "Samastipur", state: "Bihar" },
  { name: "Sasaram", state: "Bihar" },
  { name: "Sitamarhi", state: "Bihar" },
  { name: "Siwan", state: "Bihar" },

  // ── Chhattisgarh ──────────────────────────────────────────────────────────
  { name: "Ambikapur", state: "Chhattisgarh" },
  { name: "Bhilai", state: "Chhattisgarh" },
  { name: "Bilaspur", state: "Chhattisgarh" },
  { name: "Dhamtari", state: "Chhattisgarh" },
  { name: "Durg", state: "Chhattisgarh" },
  { name: "Jagdalpur", state: "Chhattisgarh" },
  { name: "Korba", state: "Chhattisgarh" },
  { name: "Mahasamund", state: "Chhattisgarh" },
  { name: "Raigarh", state: "Chhattisgarh" },
  { name: "Raipur", state: "Chhattisgarh" },
  { name: "Rajnandgaon", state: "Chhattisgarh" },

  // ── Goa ───────────────────────────────────────────────────────────────────
  { name: "Goa", state: "Goa" },
  { name: "Mapusa", state: "Goa" },
  { name: "Margao", state: "Goa" },
  { name: "Panaji", state: "Goa" },
  { name: "Ponda", state: "Goa" },
  { name: "Vasco da Gama", state: "Goa" },

  // ── Gujarat ───────────────────────────────────────────────────────────────
  { name: "Amreli", state: "Gujarat" },
  { name: "Anand", state: "Gujarat" },
  { name: "Ankleshwar", state: "Gujarat" },
  { name: "Bharuch", state: "Gujarat" },
  { name: "Bhavnagar", state: "Gujarat" },
  { name: "Bhuj", state: "Gujarat" },
  { name: "Botad", state: "Gujarat" },
  { name: "Dahod", state: "Gujarat" },
  { name: "Deesa", state: "Gujarat" },
  { name: "Gandhidham", state: "Gujarat" },
  { name: "Gandhinagar", state: "Gujarat" },
  { name: "Godhra", state: "Gujarat" },
  { name: "Gondal", state: "Gujarat" },
  { name: "Himmatnagar", state: "Gujarat" },
  { name: "Jamnagar", state: "Gujarat" },
  { name: "Junagadh", state: "Gujarat" },
  { name: "Kalol", state: "Gujarat" },
  { name: "Mehsana", state: "Gujarat" },
  { name: "Morbi", state: "Gujarat" },
  { name: "Nadiad", state: "Gujarat" },
  { name: "Navsari", state: "Gujarat" },
  { name: "Palanpur", state: "Gujarat" },
  { name: "Patan", state: "Gujarat" },
  { name: "Porbandar", state: "Gujarat" },
  { name: "Rajkot", state: "Gujarat" },
  { name: "Surendranagar", state: "Gujarat" },
  { name: "Vadodara", state: "Gujarat" },
  { name: "Valsad", state: "Gujarat" },
  { name: "Vapi", state: "Gujarat" },
  { name: "Veraval", state: "Gujarat" },

  // ── Haryana ───────────────────────────────────────────────────────────────
  { name: "Ambala", state: "Haryana" },
  { name: "Bahadurgarh", state: "Haryana" },
  { name: "Bhiwani", state: "Haryana" },
  { name: "Charkhi Dadri", state: "Haryana" },
  { name: "Fatehabad", state: "Haryana" },
  { name: "Hisar", state: "Haryana" },
  { name: "Jhajjar", state: "Haryana" },
  { name: "Jind", state: "Haryana" },
  { name: "Kaithal", state: "Haryana" },
  { name: "Karnal", state: "Haryana" },
  { name: "Kurukshetra", state: "Haryana" },
  { name: "Manesar", state: "Haryana" },
  { name: "Narnaul", state: "Haryana" },
  { name: "Narwana", state: "Haryana" },
  { name: "Palwal", state: "Haryana" },
  { name: "Panchkula", state: "Haryana" },
  { name: "Panipat", state: "Haryana" },
  { name: "Rewari", state: "Haryana" },
  { name: "Rohtak", state: "Haryana" },
  { name: "Sirsa", state: "Haryana" },
  { name: "Sonipat", state: "Haryana" },
  { name: "Thanesar", state: "Haryana" },
  { name: "Yamunanagar", state: "Haryana" },

  // ── Himachal Pradesh ──────────────────────────────────────────────────────
  { name: "Baddi", state: "Himachal Pradesh" },
  { name: "Bilaspur (HP)", state: "Himachal Pradesh" },
  { name: "Chamba", state: "Himachal Pradesh" },
  { name: "Dharamshala", state: "Himachal Pradesh" },
  { name: "Hamirpur", state: "Himachal Pradesh" },
  { name: "Kangra", state: "Himachal Pradesh" },
  { name: "Kullu", state: "Himachal Pradesh" },
  { name: "Manali", state: "Himachal Pradesh" },
  { name: "Mandi", state: "Himachal Pradesh" },
  { name: "Nahan", state: "Himachal Pradesh" },
  { name: "Palampur", state: "Himachal Pradesh" },
  { name: "Shimla", state: "Himachal Pradesh" },
  { name: "Solan", state: "Himachal Pradesh" },
  { name: "Una", state: "Himachal Pradesh" },

  // ── Jharkhand ─────────────────────────────────────────────────────────────
  { name: "Bokaro Steel City", state: "Jharkhand" },
  { name: "Chaibasa", state: "Jharkhand" },
  { name: "Daltonganj", state: "Jharkhand" },
  { name: "Deoghar", state: "Jharkhand" },
  { name: "Dhanbad", state: "Jharkhand" },
  { name: "Dumka", state: "Jharkhand" },
  { name: "Giridih", state: "Jharkhand" },
  { name: "Hazaribagh", state: "Jharkhand" },
  { name: "Jamshedpur", state: "Jharkhand" },
  { name: "Phusro", state: "Jharkhand" },
  { name: "Ramgarh", state: "Jharkhand" },
  { name: "Ranchi", state: "Jharkhand" },

  // ── Karnataka ─────────────────────────────────────────────────────────────
  { name: "Bagalkot", state: "Karnataka" },
  { name: "Ballari", state: "Karnataka" },
  { name: "Belagavi", state: "Karnataka" },
  { name: "Bidar", state: "Karnataka" },
  { name: "Chamarajanagar", state: "Karnataka" },
  { name: "Chikkaballapur", state: "Karnataka" },
  { name: "Chikkamagaluru", state: "Karnataka" },
  { name: "Chitradurga", state: "Karnataka" },
  { name: "Davanagere", state: "Karnataka" },
  { name: "Dharwad", state: "Karnataka" },
  { name: "Gadag", state: "Karnataka" },
  { name: "Gangavati", state: "Karnataka" },
  { name: "Hassan", state: "Karnataka" },
  { name: "Haveri", state: "Karnataka" },
  { name: "Hosapete", state: "Karnataka" },
  { name: "Hubballi", state: "Karnataka" },
  { name: "Kalaburagi", state: "Karnataka" },
  { name: "Karwar", state: "Karnataka" },
  { name: "Kolar", state: "Karnataka" },
  { name: "Koppal", state: "Karnataka" },
  { name: "Madikeri", state: "Karnataka" },
  { name: "Mandya", state: "Karnataka" },
  { name: "Mangaluru", state: "Karnataka" },
  { name: "Manipal", state: "Karnataka" },
  { name: "Mysuru", state: "Karnataka" },
  { name: "Raichur", state: "Karnataka" },
  { name: "Ramanagara", state: "Karnataka" },
  { name: "Ranebennur", state: "Karnataka" },
  { name: "Robertsonpet", state: "Karnataka" },
  { name: "Shivamogga", state: "Karnataka" },
  { name: "Tumakuru", state: "Karnataka" },
  { name: "Udupi", state: "Karnataka" },
  { name: "Vijayapura", state: "Karnataka" },
  { name: "Yadgir", state: "Karnataka" },

  // ── Kerala ────────────────────────────────────────────────────────────────
  { name: "Alappuzha", state: "Kerala" },
  { name: "Aluva", state: "Kerala" },
  { name: "Ernakulam", state: "Kerala" },
  { name: "Kannur", state: "Kerala" },
  { name: "Kasaragod", state: "Kerala" },
  { name: "Kollam", state: "Kerala" },
  { name: "Kottayam", state: "Kerala" },
  { name: "Kozhikode", state: "Kerala" },
  { name: "Malappuram", state: "Kerala" },
  { name: "Munnar", state: "Kerala" },
  { name: "Palakkad", state: "Kerala" },
  { name: "Pathanamthitta", state: "Kerala" },
  { name: "Perinthalmanna", state: "Kerala" },
  { name: "Thalassery", state: "Kerala" },
  { name: "Thiruvananthapuram", state: "Kerala" },
  { name: "Thrissur", state: "Kerala" },
  { name: "Tirur", state: "Kerala" },
  { name: "Wayanad", state: "Kerala" },

  // ── Madhya Pradesh ────────────────────────────────────────────────────────
  { name: "Balaghat", state: "Madhya Pradesh" },
  { name: "Betul", state: "Madhya Pradesh" },
  { name: "Bhind", state: "Madhya Pradesh" },
  { name: "Bhopal", state: "Madhya Pradesh" },
  { name: "Burhanpur", state: "Madhya Pradesh" },
  { name: "Chhatarpur", state: "Madhya Pradesh" },
  { name: "Chhindwara", state: "Madhya Pradesh" },
  { name: "Damoh", state: "Madhya Pradesh" },
  { name: "Datia", state: "Madhya Pradesh" },
  { name: "Dewas", state: "Madhya Pradesh" },
  { name: "Guna", state: "Madhya Pradesh" },
  { name: "Gwalior", state: "Madhya Pradesh" },
  { name: "Itarsi", state: "Madhya Pradesh" },
  { name: "Jabalpur", state: "Madhya Pradesh" },
  { name: "Katni", state: "Madhya Pradesh" },
  { name: "Khandwa", state: "Madhya Pradesh" },
  { name: "Khargone", state: "Madhya Pradesh" },
  { name: "Mandsaur", state: "Madhya Pradesh" },
  { name: "Morena", state: "Madhya Pradesh" },
  { name: "Narmadapuram", state: "Madhya Pradesh" },
  { name: "Neemuch", state: "Madhya Pradesh" },
  { name: "Pithampur", state: "Madhya Pradesh" },
  { name: "Ratlam", state: "Madhya Pradesh" },
  { name: "Rewa", state: "Madhya Pradesh" },
  { name: "Sagar", state: "Madhya Pradesh" },
  { name: "Satna", state: "Madhya Pradesh" },
  { name: "Sehore", state: "Madhya Pradesh" },
  { name: "Seoni", state: "Madhya Pradesh" },
  { name: "Shivpuri", state: "Madhya Pradesh" },
  { name: "Singrauli", state: "Madhya Pradesh" },
  { name: "Ujjain", state: "Madhya Pradesh" },
  { name: "Vidisha", state: "Madhya Pradesh" },

  // ── Maharashtra ───────────────────────────────────────────────────────────
  { name: "Ahmednagar", state: "Maharashtra" },
  { name: "Akola", state: "Maharashtra" },
  { name: "Amravati", state: "Maharashtra" },
  { name: "Baramati", state: "Maharashtra" },
  { name: "Beed", state: "Maharashtra" },
  { name: "Bhiwandi", state: "Maharashtra" },
  { name: "Bhusawal", state: "Maharashtra" },
  { name: "Chandrapur", state: "Maharashtra" },
  { name: "Chhatrapati Sambhajinagar", state: "Maharashtra" },
  { name: "Dharashiv", state: "Maharashtra" },
  { name: "Dhule", state: "Maharashtra" },
  { name: "Dombivli", state: "Maharashtra" },
  { name: "Gondia", state: "Maharashtra" },
  { name: "Ichalkaranji", state: "Maharashtra" },
  { name: "Jalgaon", state: "Maharashtra" },
  { name: "Jalna", state: "Maharashtra" },
  { name: "Kalyan", state: "Maharashtra" },
  { name: "Kolhapur", state: "Maharashtra" },
  { name: "Latur", state: "Maharashtra" },
  { name: "Malegaon", state: "Maharashtra" },
  { name: "Mira-Bhayandar", state: "Maharashtra" },
  { name: "Nanded", state: "Maharashtra" },
  { name: "Nashik", state: "Maharashtra" },
  { name: "Palghar", state: "Maharashtra" },
  { name: "Panvel", state: "Maharashtra" },
  { name: "Parbhani", state: "Maharashtra" },
  { name: "Pimpri-Chinchwad", state: "Maharashtra" },
  { name: "Ratnagiri", state: "Maharashtra" },
  { name: "Sangli", state: "Maharashtra" },
  { name: "Satara", state: "Maharashtra" },
  { name: "Solapur", state: "Maharashtra" },
  { name: "Ulhasnagar", state: "Maharashtra" },
  { name: "Vasai-Virar", state: "Maharashtra" },
  { name: "Wardha", state: "Maharashtra" },
  { name: "Yavatmal", state: "Maharashtra" },

  // ── Manipur ───────────────────────────────────────────────────────────────
  { name: "Bishnupur", state: "Manipur" },
  { name: "Churachandpur", state: "Manipur" },
  { name: "Imphal", state: "Manipur" },
  { name: "Thoubal", state: "Manipur" },

  // ── Meghalaya ─────────────────────────────────────────────────────────────
  { name: "Jowai", state: "Meghalaya" },
  { name: "Nongstoin", state: "Meghalaya" },
  { name: "Shillong", state: "Meghalaya" },
  { name: "Tura", state: "Meghalaya" },

  // ── Mizoram ───────────────────────────────────────────────────────────────
  { name: "Aizawl", state: "Mizoram" },
  { name: "Champhai", state: "Mizoram" },
  { name: "Lunglei", state: "Mizoram" },

  // ── Nagaland ──────────────────────────────────────────────────────────────
  { name: "Dimapur", state: "Nagaland" },
  { name: "Kohima", state: "Nagaland" },
  { name: "Mokokchung", state: "Nagaland" },

  // ── Odisha ────────────────────────────────────────────────────────────────
  { name: "Balasore", state: "Odisha" },
  { name: "Baripada", state: "Odisha" },
  { name: "Berhampur", state: "Odisha" },
  { name: "Bhadrak", state: "Odisha" },
  { name: "Bhubaneswar", state: "Odisha" },
  { name: "Cuttack", state: "Odisha" },
  { name: "Dhenkanal", state: "Odisha" },
  { name: "Jharsuguda", state: "Odisha" },
  { name: "Paradip", state: "Odisha" },
  { name: "Puri", state: "Odisha" },
  { name: "Rourkela", state: "Odisha" },
  { name: "Sambalpur", state: "Odisha" },

  // ── Punjab ────────────────────────────────────────────────────────────────
  { name: "Abohar", state: "Punjab" },
  { name: "Amritsar", state: "Punjab" },
  { name: "Barnala", state: "Punjab" },
  { name: "Batala", state: "Punjab" },
  { name: "Bathinda", state: "Punjab" },
  { name: "Faridkot", state: "Punjab" },
  { name: "Firozpur", state: "Punjab" },
  { name: "Gurdaspur", state: "Punjab" },
  { name: "Hoshiarpur", state: "Punjab" },
  { name: "Jalandhar", state: "Punjab" },
  { name: "Kapurthala", state: "Punjab" },
  { name: "Khanna", state: "Punjab" },
  { name: "Ludhiana", state: "Punjab" },
  { name: "Malerkotla", state: "Punjab" },
  { name: "Moga", state: "Punjab" },
  { name: "Mohali", state: "Punjab" },
  { name: "Muktsar", state: "Punjab" },
  { name: "Pathankot", state: "Punjab" },
  { name: "Patiala", state: "Punjab" },
  { name: "Phagwara", state: "Punjab" },
  { name: "Rupnagar", state: "Punjab" },
  { name: "Sangrur", state: "Punjab" },
  { name: "Zirakpur", state: "Punjab" },

  // ── Rajasthan ─────────────────────────────────────────────────────────────
  { name: "Ajmer", state: "Rajasthan" },
  { name: "Alwar", state: "Rajasthan" },
  { name: "Banswara", state: "Rajasthan" },
  { name: "Barmer", state: "Rajasthan" },
  { name: "Beawar", state: "Rajasthan" },
  { name: "Bharatpur", state: "Rajasthan" },
  { name: "Bhilwara", state: "Rajasthan" },
  { name: "Bhiwadi", state: "Rajasthan" },
  { name: "Bikaner", state: "Rajasthan" },
  { name: "Bundi", state: "Rajasthan" },
  { name: "Chittorgarh", state: "Rajasthan" },
  { name: "Churu", state: "Rajasthan" },
  { name: "Dholpur", state: "Rajasthan" },
  { name: "Hanumangarh", state: "Rajasthan" },
  { name: "Jaisalmer", state: "Rajasthan" },
  { name: "Jhunjhunu", state: "Rajasthan" },
  { name: "Jodhpur", state: "Rajasthan" },
  { name: "Kishangarh", state: "Rajasthan" },
  { name: "Kota", state: "Rajasthan" },
  { name: "Nagaur", state: "Rajasthan" },
  { name: "Pali", state: "Rajasthan" },
  { name: "Sikar", state: "Rajasthan" },
  { name: "Sri Ganganagar", state: "Rajasthan" },
  { name: "Tonk", state: "Rajasthan" },
  { name: "Udaipur", state: "Rajasthan" },

  // ── Sikkim ────────────────────────────────────────────────────────────────
  { name: "Gangtok", state: "Sikkim" },
  { name: "Namchi", state: "Sikkim" },

  // ── Tamil Nadu ────────────────────────────────────────────────────────────
  { name: "Ambur", state: "Tamil Nadu" },
  { name: "Avadi", state: "Tamil Nadu" },
  { name: "Chengalpattu", state: "Tamil Nadu" },
  { name: "Cuddalore", state: "Tamil Nadu" },
  { name: "Dindigul", state: "Tamil Nadu" },
  { name: "Erode", state: "Tamil Nadu" },
  { name: "Hosur", state: "Tamil Nadu" },
  { name: "Kanchipuram", state: "Tamil Nadu" },
  { name: "Karaikudi", state: "Tamil Nadu" },
  { name: "Karur", state: "Tamil Nadu" },
  { name: "Krishnagiri", state: "Tamil Nadu" },
  { name: "Kumbakonam", state: "Tamil Nadu" },
  { name: "Madurai", state: "Tamil Nadu" },
  { name: "Nagercoil", state: "Tamil Nadu" },
  { name: "Namakkal", state: "Tamil Nadu" },
  { name: "Neyveli", state: "Tamil Nadu" },
  { name: "Ooty", state: "Tamil Nadu" },
  { name: "Pollachi", state: "Tamil Nadu" },
  { name: "Pudukkottai", state: "Tamil Nadu" },
  { name: "Rajapalayam", state: "Tamil Nadu" },
  { name: "Ranipet", state: "Tamil Nadu" },
  { name: "Salem", state: "Tamil Nadu" },
  { name: "Sivakasi", state: "Tamil Nadu" },
  { name: "Tambaram", state: "Tamil Nadu" },
  { name: "Thanjavur", state: "Tamil Nadu" },
  { name: "Thoothukudi", state: "Tamil Nadu" },
  { name: "Tiruchirappalli", state: "Tamil Nadu" },
  { name: "Tirunelveli", state: "Tamil Nadu" },
  { name: "Tiruppur", state: "Tamil Nadu" },
  { name: "Tiruvannamalai", state: "Tamil Nadu" },
  { name: "Vellore", state: "Tamil Nadu" },
  { name: "Villupuram", state: "Tamil Nadu" },

  // ── Telangana ─────────────────────────────────────────────────────────────
  { name: "Adilabad", state: "Telangana" },
  { name: "Karimnagar", state: "Telangana" },
  { name: "Khammam", state: "Telangana" },
  { name: "Mahbubnagar", state: "Telangana" },
  { name: "Mancherial", state: "Telangana" },
  { name: "Miryalaguda", state: "Telangana" },
  { name: "Nalgonda", state: "Telangana" },
  { name: "Nizamabad", state: "Telangana" },
  { name: "Ramagundam", state: "Telangana" },
  { name: "Sangareddy", state: "Telangana" },
  { name: "Secunderabad", state: "Telangana" },
  { name: "Siddipet", state: "Telangana" },
  { name: "Suryapet", state: "Telangana" },
  { name: "Warangal", state: "Telangana" },

  // ── Tripura ───────────────────────────────────────────────────────────────
  { name: "Agartala", state: "Tripura" },
  { name: "Dharmanagar", state: "Tripura" },
  { name: "Udaipur (TR)", state: "Tripura" },

  // ── Uttar Pradesh ─────────────────────────────────────────────────────────
  { name: "Agra", state: "Uttar Pradesh" },
  { name: "Aligarh", state: "Uttar Pradesh" },
  { name: "Amroha", state: "Uttar Pradesh" },
  { name: "Ayodhya", state: "Uttar Pradesh" },
  { name: "Azamgarh", state: "Uttar Pradesh" },
  { name: "Bahraich", state: "Uttar Pradesh" },
  { name: "Ballia", state: "Uttar Pradesh" },
  { name: "Banda", state: "Uttar Pradesh" },
  { name: "Barabanki", state: "Uttar Pradesh" },
  { name: "Bareilly", state: "Uttar Pradesh" },
  { name: "Basti", state: "Uttar Pradesh" },
  { name: "Bijnor", state: "Uttar Pradesh" },
  { name: "Budaun", state: "Uttar Pradesh" },
  { name: "Bulandshahr", state: "Uttar Pradesh" },
  { name: "Deoria", state: "Uttar Pradesh" },
  { name: "Etah", state: "Uttar Pradesh" },
  { name: "Etawah", state: "Uttar Pradesh" },
  { name: "Farrukhabad", state: "Uttar Pradesh" },
  { name: "Fatehpur", state: "Uttar Pradesh" },
  { name: "Firozabad", state: "Uttar Pradesh" },
  { name: "Ghazipur", state: "Uttar Pradesh" },
  { name: "Gonda", state: "Uttar Pradesh" },
  { name: "Gorakhpur", state: "Uttar Pradesh" },
  { name: "Hapur", state: "Uttar Pradesh" },
  { name: "Hardoi", state: "Uttar Pradesh" },
  { name: "Hathras", state: "Uttar Pradesh" },
  { name: "Jaunpur", state: "Uttar Pradesh" },
  { name: "Jhansi", state: "Uttar Pradesh" },
  { name: "Kanpur", state: "Uttar Pradesh" },
  { name: "Lakhimpur Kheri", state: "Uttar Pradesh" },
  { name: "Lalitpur", state: "Uttar Pradesh" },
  { name: "Mainpuri", state: "Uttar Pradesh" },
  { name: "Mathura", state: "Uttar Pradesh" },
  { name: "Mau", state: "Uttar Pradesh" },
  { name: "Meerut", state: "Uttar Pradesh" },
  { name: "Mirzapur", state: "Uttar Pradesh" },
  { name: "Modinagar", state: "Uttar Pradesh" },
  { name: "Moradabad", state: "Uttar Pradesh" },
  { name: "Muzaffarnagar", state: "Uttar Pradesh" },
  { name: "Orai", state: "Uttar Pradesh" },
  { name: "Pilibhit", state: "Uttar Pradesh" },
  { name: "Pratapgarh", state: "Uttar Pradesh" },
  { name: "Prayagraj", state: "Uttar Pradesh" },
  { name: "Raebareli", state: "Uttar Pradesh" },
  { name: "Rampur", state: "Uttar Pradesh" },
  { name: "Saharanpur", state: "Uttar Pradesh" },
  { name: "Sambhal", state: "Uttar Pradesh" },
  { name: "Shahjahanpur", state: "Uttar Pradesh" },
  { name: "Sitapur", state: "Uttar Pradesh" },
  { name: "Sultanpur", state: "Uttar Pradesh" },
  { name: "Unnao", state: "Uttar Pradesh" },
  { name: "Varanasi", state: "Uttar Pradesh" },

  // ── Uttarakhand ───────────────────────────────────────────────────────────
  { name: "Almora", state: "Uttarakhand" },
  { name: "Dehradun", state: "Uttarakhand" },
  { name: "Haldwani", state: "Uttarakhand" },
  { name: "Haridwar", state: "Uttarakhand" },
  { name: "Kashipur", state: "Uttarakhand" },
  { name: "Mussoorie", state: "Uttarakhand" },
  { name: "Nainital", state: "Uttarakhand" },
  { name: "Pithoragarh", state: "Uttarakhand" },
  { name: "Rishikesh", state: "Uttarakhand" },
  { name: "Roorkee", state: "Uttarakhand" },
  { name: "Rudrapur", state: "Uttarakhand" },

  // ── West Bengal ───────────────────────────────────────────────────────────
  { name: "Alipurduar", state: "West Bengal" },
  { name: "Asansol", state: "West Bengal" },
  { name: "Baharampur", state: "West Bengal" },
  { name: "Balurghat", state: "West Bengal" },
  { name: "Bankura", state: "West Bengal" },
  { name: "Bardhaman", state: "West Bengal" },
  { name: "Barrackpore", state: "West Bengal" },
  { name: "Basirhat", state: "West Bengal" },
  { name: "Cooch Behar", state: "West Bengal" },
  { name: "Darjeeling", state: "West Bengal" },
  { name: "Durgapur", state: "West Bengal" },
  { name: "Haldia", state: "West Bengal" },
  { name: "Howrah", state: "West Bengal" },
  { name: "Jalpaiguri", state: "West Bengal" },
  { name: "Kalyani", state: "West Bengal" },
  { name: "Kharagpur", state: "West Bengal" },
  { name: "Krishnanagar", state: "West Bengal" },
  { name: "Malda", state: "West Bengal" },
  { name: "Medinipur", state: "West Bengal" },
  { name: "Nadia", state: "West Bengal" },
  { name: "Purulia", state: "West Bengal" },
  { name: "Raiganj", state: "West Bengal" },
  { name: "Ranaghat", state: "West Bengal" },
  { name: "Serampore", state: "West Bengal" },
  { name: "Siliguri", state: "West Bengal" },

  // ── Other Union Territories ───────────────────────────────────────────────
  { name: "Daman", state: "Dadra & Nagar Haveli and Daman & Diu" },
  { name: "Diu", state: "Dadra & Nagar Haveli and Daman & Diu" },
  { name: "Silvassa", state: "Dadra & Nagar Haveli and Daman & Diu" },
  { name: "Anantnag", state: "Jammu & Kashmir" },
  { name: "Baramulla", state: "Jammu & Kashmir" },
  { name: "Jammu", state: "Jammu & Kashmir" },
  { name: "Kathua", state: "Jammu & Kashmir" },
  { name: "Srinagar", state: "Jammu & Kashmir" },
  { name: "Udhampur", state: "Jammu & Kashmir" },
  { name: "Kargil", state: "Ladakh" },
  { name: "Leh", state: "Ladakh" },
  { name: "Kavaratti", state: "Lakshadweep" },
  { name: "Port Blair", state: "Andaman & Nicobar Islands" },
  { name: "Karaikal", state: "Puducherry" },
  { name: "Puducherry", state: "Puducherry" },
];

export const INDIA_CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  "new delhi": "Delhi",
  "delhi ncr": "Delhi",
  ncr: "Delhi",
  gurgaon: "Gurugram",
  bombay: "Mumbai",
  calcutta: "Kolkata",
  madras: "Chennai",
  cochin: "Kochi",
  mysore: "Mysuru",
  baroda: "Vadodara",
  vizag: "Visakhapatnam",
  trivandrum: "Thiruvananthapuram",
  calicut: "Kozhikode",
  trichy: "Tiruchirappalli",
  pondicherry: "Puducherry",
  pondy: "Puducherry",
  mangalore: "Mangaluru",
  hubli: "Hubballi",
  "hubli-dharwad": "Hubballi",
  belgaum: "Belagavi",
  bellary: "Ballari",
  gulbarga: "Kalaburagi",
  bijapur: "Vijayapura",
  shimoga: "Shivamogga",
  tumkur: "Tumakuru",
  hospet: "Hosapete",
  chickmagalur: "Chikkamagaluru",
  allahabad: "Prayagraj",
  banaras: "Varanasi",
  benares: "Varanasi",
  faizabad: "Ayodhya",
  aurangabad: "Chhatrapati Sambhajinagar",
  "sambhaji nagar": "Chhatrapati Sambhajinagar",
  osmanabad: "Dharashiv",
  ahilyanagar: "Ahmednagar",
  hoshangabad: "Narmadapuram",
  tuticorin: "Thoothukudi",
  alleppey: "Alappuzha",
  quilon: "Kollam",
  palghat: "Palakkad",
  trichur: "Thrissur",
  cannanore: "Kannur",
  burdwan: "Bardhaman",
  midnapore: "Medinipur",
  berhampore: "Baharampur",
  "greater noida west": "Greater Noida",
  "noida extension": "Greater Noida",
  "sas nagar": "Mohali",
  "ajitgarh": "Mohali",
  "rajahmahendravaram": "Rajahmundry",
  "cuddapah": "Kadapa",
  "sri vijaya puram": "Port Blair",
  "udhagamandalam": "Ooty",
  gauhati: "Guwahati",
  poona: "Pune",
  simla: "Shimla",
  jullundur: "Jalandhar",
  bezwada: "Vijayawada",
  "navi mumbai panvel": "Panvel",
  "pimpari chinchwad": "Pimpri-Chinchwad",
  pcmc: "Pimpri-Chinchwad",
  ganganagar: "Sri Ganganagar",
  bokaro: "Bokaro Steel City",
  "daman and diu": "Daman",
};

const REVERSE_ALIAS_TERMS: Record<string, string[]> = {};
for (const [alias, canonical] of Object.entries(INDIA_CITY_ALIASES)) {
  const key = canonical.toLowerCase();
  if (!REVERSE_ALIAS_TERMS[key]) REVERSE_ALIAS_TERMS[key] = [];
  REVERSE_ALIAS_TERMS[key].push(alias);
}

/**
 * Filter cities by city name, state name, or well-known alias (e.g. Bangalore, Gurgaon, Vizag).
 * Returns popular cities first when query is empty.
 */
export function filterIndiaCities(query: string, limit = 80): IndiaCityEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    const popular = INDIA_CITY_RECORDS.filter((c) => c.isPopular);
    const rest = INDIA_CITY_RECORDS.filter((c) => !c.isPopular);
    return [...popular, ...rest].slice(0, limit);
  }

  const aliasTarget = INDIA_CITY_ALIASES[needle];
  const scored: { entry: IndiaCityEntry; score: number }[] = [];

  for (const entry of INDIA_CITY_RECORDS) {
    const lowerName = entry.name.toLowerCase();
    const lowerState = entry.state.toLowerCase();
    const aliases = REVERSE_ALIAS_TERMS[lowerName] || [];

    let score = 0;
    if (lowerName === needle || (aliasTarget && entry.name === aliasTarget)) {
      score = 100;
    } else if (lowerName.startsWith(needle)) {
      score = 80 + (entry.isPopular ? 10 : 0);
    } else if (aliases.some((a) => a.startsWith(needle))) {
      score = 75;
    } else if (lowerName.includes(needle)) {
      score = 60 + (entry.isPopular ? 5 : 0);
    } else if (aliases.some((a) => a.includes(needle))) {
      score = 55;
    } else if (lowerState.includes(needle)) {
      score = 30 + (entry.isPopular ? 5 : 0);
    }

    if (score > 0) scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));
  return scored.slice(0, limit).map((s) => s.entry);
}

export interface IndiaStateSummary {
  state: string;
  count: number;
}

const STATE_CITY_MAP = new Map<string, IndiaCityEntry[]>();
const CITY_TO_STATE_MAP = new Map<string, string>();

for (const entry of INDIA_CITY_RECORDS) {
  CITY_TO_STATE_MAP.set(entry.name.toLowerCase(), entry.state);
  const bucket = STATE_CITY_MAP.get(entry.state);
  if (bucket) {
    bucket.push(entry);
  } else {
    STATE_CITY_MAP.set(entry.state, [entry]);
  }
}

for (const list of STATE_CITY_MAP.values()) {
  list.sort((a, b) => a.name.localeCompare(b.name));
}

/** All 36 Indian States & Union Territories with their curated city counts, sorted A–Z. */
export const INDIA_STATES: IndiaStateSummary[] = Array.from(STATE_CITY_MAP.entries())
  .map(([state, cities]) => ({ state, count: cities.length }))
  .sort((a, b) => a.state.localeCompare(b.state));

/** Returns all curated cities in a given Indian state/UT, sorted A–Z. */
export function getCitiesByState(state: string): IndiaCityEntry[] {
  return STATE_CITY_MAP.get(state) || [];
}

/** Looks up the state/UT name for a canonical city name (if present). */
export function getStateForCity(city: string): string {
  return CITY_TO_STATE_MAP.get(city.trim().toLowerCase()) || "";
}

/** Compact list of top metro pills shown above the State → City browser. */
export const QUICK_POPULAR_CITIES: string[] = [
  "Delhi",
  "Mumbai",
  "Bengaluru",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Ahmedabad",
  "Gurugram",
  "Noida",
  "Jaipur",
  "Kochi",
];
