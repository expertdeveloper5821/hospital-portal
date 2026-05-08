export interface ICD10Code {
  code:     string;
  label:    string;
  category: string;
}

export const ICD10_CODES: ICD10Code[] = [
  // Infections
  { code: "A09",    label: "Gastroenteritis and colitis of unspecified origin",           category: "Infections" },
  { code: "A49.9",  label: "Bacterial infection, unspecified",                            category: "Infections" },
  { code: "B34.9",  label: "Viral infection, unspecified",                                category: "Infections" },
  { code: "B37.9",  label: "Candidiasis, unspecified",                                    category: "Infections" },
  { code: "A41.9",  label: "Sepsis, unspecified organism",                                category: "Infections" },

  // Endocrine / Metabolic
  { code: "E11.9",  label: "Type 2 diabetes mellitus without complications",              category: "Endocrine" },
  { code: "E10.9",  label: "Type 1 diabetes mellitus without complications",              category: "Endocrine" },
  { code: "E03.9",  label: "Hypothyroidism, unspecified",                                 category: "Endocrine" },
  { code: "E05.90", label: "Thyrotoxicosis, unspecified, without thyrotoxic crisis",      category: "Endocrine" },
  { code: "E55.9",  label: "Vitamin D deficiency, unspecified",                           category: "Endocrine" },
  { code: "E78.5",  label: "Hyperlipidaemia, unspecified",                                category: "Endocrine" },
  { code: "E66.9",  label: "Obesity, unspecified",                                        category: "Endocrine" },
  { code: "E11.65", label: "Type 2 diabetes mellitus with hyperglycaemia",               category: "Endocrine" },

  // Cardiovascular
  { code: "I10",    label: "Essential (primary) hypertension",                            category: "Cardiovascular" },
  { code: "I25.10", label: "Atherosclerotic heart disease of native coronary artery",     category: "Cardiovascular" },
  { code: "I50.9",  label: "Heart failure, unspecified",                                  category: "Cardiovascular" },
  { code: "I48.91", label: "Unspecified atrial fibrillation",                             category: "Cardiovascular" },
  { code: "I20.9",  label: "Angina pectoris, unspecified",                                category: "Cardiovascular" },
  { code: "I21.9",  label: "Acute myocardial infarction, unspecified",                   category: "Cardiovascular" },

  // Respiratory
  { code: "J00",    label: "Acute nasopharyngitis (common cold)",                         category: "Respiratory" },
  { code: "J06.9",  label: "Acute upper respiratory infection, unspecified",              category: "Respiratory" },
  { code: "J18.9",  label: "Pneumonia, unspecified organism",                             category: "Respiratory" },
  { code: "J45.20", label: "Mild intermittent asthma, uncomplicated",                    category: "Respiratory" },
  { code: "J44.1",  label: "COPD with acute exacerbation",                               category: "Respiratory" },
  { code: "J20.9",  label: "Acute bronchitis, unspecified",                              category: "Respiratory" },
  { code: "R05.9",  label: "Cough, unspecified",                                          category: "Respiratory" },

  // Digestive
  { code: "K21.0",  label: "Gastro-oesophageal reflux disease with oesophagitis",        category: "Digestive" },
  { code: "K29.70", label: "Gastritis, unspecified, without bleeding",                   category: "Digestive" },
  { code: "K59.00", label: "Constipation, unspecified",                                  category: "Digestive" },
  { code: "K80.20", label: "Calculus of gallbladder without cholecystitis, unspecified", category: "Digestive" },
  { code: "R10.9",  label: "Abdominal pain, unspecified",                                category: "Digestive" },

  // Musculoskeletal
  { code: "M54.5",  label: "Low back pain",                                              category: "Musculoskeletal" },
  { code: "M54.2",  label: "Cervicalgia",                                                category: "Musculoskeletal" },
  { code: "M25.50", label: "Pain in joint, unspecified",                                 category: "Musculoskeletal" },
  { code: "M10.9",  label: "Gout, unspecified",                                          category: "Musculoskeletal" },
  { code: "M06.9",  label: "Rheumatoid arthritis, unspecified",                          category: "Musculoskeletal" },

  // Genitourinary
  { code: "N39.0",  label: "Urinary tract infection, site not specified",                category: "Genitourinary" },
  { code: "N40.0",  label: "Benign prostatic hyperplasia without LUTS",                 category: "Genitourinary" },
  { code: "N18.9",  label: "Chronic kidney disease, unspecified",                        category: "Genitourinary" },
  { code: "N20.0",  label: "Calculus of kidney",                                         category: "Genitourinary" },

  // Neurological
  { code: "G43.909", label: "Migraine, unspecified, not intractable",                   category: "Neurological" },
  { code: "G47.00",  label: "Insomnia, unspecified",                                    category: "Neurological" },
  { code: "R51.9",   label: "Headache, unspecified",                                    category: "Neurological" },
  { code: "G40.909", label: "Epilepsy, unspecified, not intractable",                   category: "Neurological" },

  // Skin
  { code: "L50.9",  label: "Urticaria, unspecified",                                    category: "Skin" },
  { code: "L30.9",  label: "Dermatitis, unspecified",                                   category: "Skin" },
  { code: "L70.0",  label: "Acne vulgaris",                                             category: "Skin" },

  // Mental Health
  { code: "F32.9",  label: "Major depressive disorder, single episode, unspecified",    category: "Mental Health" },
  { code: "F41.1",  label: "Generalised anxiety disorder",                              category: "Mental Health" },

  // Symptoms
  { code: "R00.0",  label: "Tachycardia, unspecified",                                  category: "Symptoms" },
  { code: "R50.9",  label: "Fever, unspecified",                                        category: "Symptoms" },
  { code: "R73.09", label: "Other abnormal glucose",                                    category: "Symptoms" },
];

export function searchICD10(query: string, limit = 10): ICD10Code[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ICD10_CODES.filter(
    (c) => c.code.toLowerCase().includes(q) || c.label.toLowerCase().includes(q)
  ).slice(0, limit);
}
