import { ContentTranslationModel, ContentEntity } from '../models/contentTranslation.model';

type Lang = 'en' | 'fr' | 'rw';

const SEED: Array<{ entity: ContentEntity; key: string; lang: 'fr' | 'rw'; name: string; description?: string }> = [
  { entity: 'facility_type', key: 'hospital', lang: 'fr', name: 'Hôpital' },
  { entity: 'facility_type', key: 'clinic', lang: 'fr', name: 'Clinique' },
  { entity: 'facility_type', key: 'laboratory', lang: 'fr', name: 'Laboratoire' },
  { entity: 'facility_type', key: 'pharmacy', lang: 'fr', name: 'Pharmacie' },
  { entity: 'facility_type', key: 'specialist_center', lang: 'fr', name: 'Centre spécialisé' },
  { entity: 'facility_type', key: 'maternity', lang: 'fr', name: 'Maternité' },
  { entity: 'facility_type', key: 'hospital', lang: 'rw', name: 'Ibitaro' },
  { entity: 'facility_type', key: 'clinic', lang: 'rw', name: 'Ivuriro' },
  { entity: 'facility_type', key: 'laboratory', lang: 'rw', name: 'Laboratwari' },
  { entity: 'facility_type', key: 'pharmacy', lang: 'rw', name: 'Farumasi' },
  { entity: 'facility_type', key: 'specialist_center', lang: 'rw', name: "Ikigo cy'impuguke" },
  { entity: 'facility_type', key: 'maternity', lang: 'rw', name: 'Ababyeyi' },
  { entity: 'service', key: 'general-consultation', lang: 'fr', name: 'Consultation de médecine générale', description: 'Consultation ambulatoire avec un médecin généraliste.' },
  { entity: 'service', key: 'complete-blood-count', lang: 'fr', name: 'Numération formule sanguine', description: 'Analyse du sang : globules, hémoglobine et plaquettes.' },
  { entity: 'service', key: 'malaria-test', lang: 'fr', name: 'Test de diagnostic du paludisme' },
  { entity: 'service', key: 'fasting-blood-glucose', lang: 'fr', name: 'Glycémie à jeun' },
  { entity: 'service', key: 'chest-x-ray', lang: 'fr', name: 'Radiographie du thorax' },
  { entity: 'service', key: 'ultrasound', lang: 'fr', name: 'Échographie obstétricale et abdominale' },
  { entity: 'service', key: 'maternal-prenatal-care', lang: 'fr', name: 'Soins maternels et prénatals' },
  { entity: 'service', key: 'dental-checkup', lang: 'fr', name: 'Contrôle et détartrage dentaire' },
  { entity: 'service', key: 'pediatric-consultation', lang: 'fr', name: 'Consultation de pédiatrie' },
  { entity: 'service', key: 'general-consultation', lang: 'rw', name: 'Kuganira na muganga rusange' },
  { entity: 'service', key: 'complete-blood-count', lang: 'rw', name: "Ikizamini cyuzuye cy'amaraso" },
  { entity: 'service', key: 'malaria-test', lang: 'rw', name: 'Ikizamini cya malariya' },
  { entity: 'service', key: 'fasting-blood-glucose', lang: 'rw', name: "Ikizamini cy'isukari utariye" },
  { entity: 'service', key: 'chest-x-ray', lang: 'rw', name: "Isuzuma rya radiyo y'igituza" },
  { entity: 'service', key: 'ultrasound', lang: 'rw', name: 'Isuzuma rya ultrasoni' },
  { entity: 'service', key: 'maternal-prenatal-care', lang: 'rw', name: 'Kwitabwaho ku babyeyi' },
  { entity: 'service', key: 'dental-checkup', lang: 'rw', name: "Isuzuma ry'amenyo" },
  { entity: 'service', key: 'pediatric-consultation', lang: 'rw', name: "Kuganira na muganga w'abana" },
  { entity: 'medicine_category', key: 'Pain relief', lang: 'fr', name: 'Soulagement de la douleur' },
  { entity: 'medicine_category', key: 'Antibiotics', lang: 'fr', name: 'Antibiotiques' },
  { entity: 'medicine_category', key: 'Cold chain', lang: 'fr', name: 'Chaîne du froid' },
  { entity: 'medicine_category', key: 'Diabetes', lang: 'fr', name: 'Diabète' },
  { entity: 'medicine_category', key: 'Allergy', lang: 'fr', name: 'Allergie' },
  { entity: 'medicine_category', key: 'Stomach', lang: 'fr', name: 'Estomac' },
  { entity: 'medicine_category', key: 'Pain relief', lang: 'rw', name: 'Kugabanya ububabare' },
  { entity: 'medicine_category', key: 'Antibiotics', lang: 'rw', name: 'Antibiyotike' },
  { entity: 'medicine_category', key: 'Cold chain', lang: 'rw', name: 'Umuhondo muto' },
  { entity: 'medicine_category', key: 'Diabetes', lang: 'rw', name: 'Diyabete' },
  { entity: 'medicine_category', key: 'Allergy', lang: 'rw', name: 'Alleriji' },
  { entity: 'medicine_category', key: 'Stomach', lang: 'rw', name: 'Inda' },
];

export const contentTranslationService = {
  async ensureSeed() {
    await Promise.all(
      SEED.map((row) =>
        ContentTranslationModel.updateOne(
          { entity: row.entity, key: row.key, lang: row.lang },
          { $set: row },
          { upsert: true }
        )
      )
    );
  },

  async mapFor(lang: Lang) {
    if (lang === 'en') return new Map<string, { name: string; description?: string }>();
    const rows = await ContentTranslationModel.find({ lang });
    return new Map(rows.map((row) => [`${row.entity}:${row.key}`, { name: row.name, description: row.description }]));
  },

  async localize<T>(value: T, lang: Lang): Promise<T> {
    if (lang === 'en') return value;
    const dictionary = await this.mapFor(lang);
    const copy = JSON.parse(JSON.stringify(value)) as T;
    const walk = (node: unknown) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach(walk);
        return;
      }
      const record = node as Record<string, unknown>;
      if (typeof record.serviceName === 'string' && typeof record.slug === 'string' && !record.facilityName) {
        const hit = dictionary.get(`service:${record.slug}`);
        if (hit) {
          record.serviceName = hit.name;
          if (hit.description) record.description = hit.description;
        }
      }
      if (typeof record.category === 'string' && (record.medicineName || record.medicine)) {
        const hit = dictionary.get(`medicine_category:${record.category}`);
        if (hit) record.categoryLabel = hit.name;
      }
      if (typeof record.facilityType === 'string' && record.facilityName) {
        const hit = dictionary.get(`facility_type:${record.facilityType}`);
        if (hit) record.facilityTypeLabel = hit.name;
      }
      Object.values(record).forEach(walk);
    };
    walk(copy);
    return copy;
  },

  async label(entity: ContentEntity, key: string, lang: Lang, fallback: string) {
    if (lang === 'en') return fallback;
    const row = await ContentTranslationModel.findOne({ entity, key, lang });
    return row?.name || fallback;
  },
};
