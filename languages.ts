export const INDIAN_LANGUAGES = [
  { id: 'English', native: 'English', speech: 'en-IN' },
  { id: 'Hindi', native: 'हिंदी', speech: 'hi-IN' },
  { id: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { id: 'Telugu', native: 'తెలుగు', speech: 'te-IN' },
  { id: 'Tamil', native: 'தமிழ்', speech: 'ta-IN' },
  { id: 'Malayalam', native: 'മലയാളം', speech: 'ml-IN' },
  { id: 'Marathi', native: 'मराठी', speech: 'mr-IN' },
  { id: 'Bengali', native: 'বাংলা', speech: 'bn-IN' },
  { id: 'Gujarati', native: 'ગુજરાતી', speech: 'gu-IN' },
  { id: 'Punjabi', native: 'ਪੰਜਾਬੀ', speech: 'pa-IN' },
  { id: 'Odia', native: 'ଓଡ଼ିଆ', speech: 'or-IN' },
  { id: 'Assamese', native: 'অসমীয়া', speech: 'as-IN' },
  { id: 'Urdu', native: 'اردو', speech: 'ur-IN' },
] as const

export type IndianLanguage = (typeof INDIAN_LANGUAGES)[number]['id']
export const languageFor = (id: string) => INDIAN_LANGUAGES.find((language) => language.id === id) ?? INDIAN_LANGUAGES[0]
export const languageOptions = INDIAN_LANGUAGES.map(({ id, native }) => ({ id, label: id === 'English' ? id : `${id} · ${native}` }))
export const isIndianLanguage = (value: string): value is IndianLanguage => INDIAN_LANGUAGES.some((language) => language.id === value)
