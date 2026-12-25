// Recorded phrases for dialogue: normalised opening words -> clips by speaker (L man, P woman, K child, corong = announcer).
export const UCAP: Record<string, Partial<Record<'L' | 'P' | 'K' | 'corong', string[]>>> = {
  'assalamualaikum': { L: ['a_salam'], P: ['kt_masuk'] },
  'baik tuan': { L: ['a_baik'], P: ['f_baik'] }, 'baik puan': { L: ['a_baik'], P: ['f_baik'] },
  'siap tuan': { L: ['a_siap'], P: ['f_siap'] },
  'selamat pagi tuan': { L: ['a_pagi'], P: ['f_pagi_t'] }, 'selamat petang tuan': { L: ['a_petang'], P: ['f_petang_t'] }, 'selamat pagi puan': { L: ['m_pagi_p'], P: ['f_pagi_p'] }, 'selamat petang puan': { L: ['m_petang_p'], P: ['f_petang_p'] },
};
