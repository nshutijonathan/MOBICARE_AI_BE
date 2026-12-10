export type IntentLang = 'en' | 'fr' | 'rw';

export type IntentKey =
  | 'hospital'
  | 'clinic'
  | 'pharmacy'
  | 'laboratory'
  | 'bloodTest'
  | 'insurance'
  | 'emergency'
  | 'medicine'
  | 'nearMe'
  | 'doctor'
  | 'appointment'
  | 'report'
  | 'treatment'
  | 'order'
  | 'delivery'
  | 'track';

export const intentKeywords: Record<IntentLang, Record<IntentKey, string[]>> = {
  en: {
    hospital: ['hospital'],
    clinic: ['clinic'],
    pharmacy: ['pharmacy', 'chemist'],
    laboratory: ['laboratory', 'laboratories', 'lab'],
    bloodTest: ['blood test', 'cbc', 'complete blood count'],
    insurance: ['insurance', 'rssb', 'mutuelle', 'rama', 'radiant', 'sanlam', 'mmi'],
    emergency: ['chest pain', 'cannot breathe', "can't breathe", 'difficulty breathing', 'shortness of breath', 'severe bleeding', 'unconscious', 'passed out', 'seizure', 'stroke', 'heart attack', 'suicide', 'kill myself', 'overdose', 'anaphylaxis'],
    medicine: ['medicine', 'medication', 'drug', 'prescription', 'paracetamol', 'amoxicillin', 'ibuprofen', 'metformin', 'insulin'],
    nearMe: ['near me', 'nearby', 'closest'],
    doctor: ['doctor', 'physician', 'gp'],
    appointment: ['appointment', 'book', 'schedule'],
    report: ['lab report', 'laboratory report', 'test result', 'blood result'],
    treatment: ['what should i take', 'which medicine should', 'recommend a medicine', 'substitute', 'better than', "what's good for"],
    order: ['order', 'buy'],
    delivery: ['deliver', 'delivery'],
    track: ['track my order', 'where is my order', 'order status'],
  },
  fr: {
    hospital: ['hôpital', 'hopital'],
    clinic: ['clinique'],
    pharmacy: ['pharmacie'],
    laboratory: ['laboratoire', 'labo'],
    bloodTest: ['prise de sang', 'analyse de sang', 'numération'],
    insurance: ['assurance', 'mutuelle', 'rssb'],
    emergency: ['douleur thoracique', 'douleur à la poitrine', 'douleur a la poitrine', 'je ne peux pas respirer', 'difficulté à respirer', 'difficulte a respirer', 'essoufflement', 'saignement grave', 'inconscient', 'évanoui', 'evanoui', 'convulsion', 'avc', 'crise cardiaque', 'suicide', 'je veux mourir', 'surdose', 'anaphylaxie'],
    medicine: ['médicament', 'medicament', 'ordonnance', 'paracétamol', 'paracetamol'],
    nearMe: ['près de moi', 'pres de moi', 'proche', 'à proximité', 'a proximite'],
    doctor: ['médecin', 'medecin', 'docteur'],
    appointment: ['rendez-vous', 'rendez vous'],
    report: ['rapport de labo', 'rapport de laboratoire', 'résultat', 'resultat', 'bilan'],
    treatment: ['que dois-je prendre', 'quel médicament', 'quel medicament', 'à la place', 'mieux que'],
    order: ['commander', 'commande'],
    delivery: ['livraison', 'livrer'],
    track: ['suivre ma commande', 'où est ma commande', 'ou est ma commande'],
  },
  rw: {
    hospital: ['ibitaro', 'bitaro'],
    clinic: ['ivuriro', 'klinik'],
    pharmacy: ['farumasi'],
    laboratory: ['laboratwari'],
    bloodTest: ["ikizamini cy'amaraso", 'amaraso'],
    insurance: ['ubwishingizi', 'mutuelle', 'rssb'],
    emergency: ['kubabara mu gatuza', 'sinshobora guhumeka', 'guhumeka bigoranye', 'kuruka amaraso', 'yararazwe', 'kugagara', 'kwiyahura', 'gushaka kwiyahura', 'surdose', 'anaphylaxie'],
    medicine: ['umuti', 'imiti', 'ordonansi'],
    nearMe: ['hafi yanjye', 'hafi'],
    doctor: ['muganga'],
    appointment: ['gahunda', 'kwiyandikisha'],
    report: ['raporo', 'ikizamini'],
    treatment: ['nakwifuza iki', 'umuti mwiza', 'mu mwanya'],
    order: ['tuma umuti', 'itumwa'],
    delivery: ['gutanga', 'bintange'],
    track: ['kurikirana itumwa', 'itumwa ryanjye'],
  },
};

export function includesPhrase(text: string, phrases: string[]) {
  const lower = text.toLowerCase();
  return phrases.some((phrase) => lower.includes(phrase.toLowerCase()));
}

export function matchesIntent(text: string, key: IntentKey) {
  return (Object.keys(intentKeywords) as IntentLang[]).some((lang) =>
    includesPhrase(text, intentKeywords[lang][key])
  );
}

export function isEmergencyText(text: string) {
  return matchesIntent(text, 'emergency');
}
