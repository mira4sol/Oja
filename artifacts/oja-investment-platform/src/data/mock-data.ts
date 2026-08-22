import type { Asset, Holding } from '@/types/asset';

export const assets: Asset[] = [
  { id: 'seplat', symbol: 'SEPLAT', name: 'Seplat Energy', category: 'Energy', type: 'Nigerian equities', price: '₦4,980.00', return: '+12.84%', description: 'A leading independent energy producer in Nigeria.', risk: 'Moderate' },
  { id: 'dangote', symbol: 'DANGCEM', name: 'Dangote Cement', category: 'Industrials', type: 'Nigerian equities', price: '₦612.50', return: '+8.43%', description: 'West Africa’s largest cement manufacturer.', risk: 'Moderate' },
  { id: 'microsoft', symbol: 'MSFT', name: 'Microsoft', category: 'Technology', type: 'US equities', price: '$415.72', return: '+21.09%', description: 'Cloud, productivity, and intelligent computing.', risk: 'Moderate' },
  { id: 'vanguard', symbol: 'VTI', name: 'Vanguard Total Market', category: 'Index fund', type: 'US equities', price: '$287.14', return: '+16.27%', description: 'Broad exposure to the entire US equity market.', risk: 'Lower' },
  { id: 'fgb', symbol: 'FGN 2029', name: 'FGN Bond 2029', category: 'Government bond', type: 'Fixed income', price: '14.55% yield', return: '+14.55%', description: 'Naira-denominated federal government bond.', risk: 'Lower' },
  { id: 'money-market', symbol: 'MMF', name: 'Oja Money Market', category: 'Cash management', type: 'Fixed income', price: '16.20% yield', return: '+16.20%', description: 'A steadier place for capital between opportunities.', risk: 'Lower' },
  { id: 'agri', symbol: '01', name: 'Kwara Farm Notes', category: 'Agriculture', type: 'Real-world assets', price: 'Coming soon', return: 'Coming soon', description: 'Patient capital for a 2,400-acre grain operation.', risk: 'Moderate', accent: 'sand' },
  { id: 'solar', symbol: '02', name: 'Lagos Solar Co-op', category: 'Infrastructure', type: 'Real-world assets', price: 'Coming soon', return: 'Coming soon', description: 'Distributed solar infrastructure with local impact.', risk: 'Moderate', accent: 'sand' },
];

export const holdings: Holding[] = [
  { symbol: 'SEPLAT', name: 'Seplat Energy', units: '18 shares', value: '₦89,640', change: '+₦10,212', positive: true, color: '#6256e8' },
  { symbol: 'VTI', name: 'Vanguard Total Market', units: '4.2 shares', value: '$1,205', change: '+$168', positive: true, color: '#aaa0ff' },
  { symbol: 'FGN', name: 'FGN Bond 2029', units: '₦52,000 face', value: '₦51,480', change: '+₦1,480', positive: true, color: '#d8b878' },
  { symbol: 'MSFT', name: 'Microsoft', units: '0.8 shares', value: '$333', change: '+$58', positive: true, color: '#36a878' },
];
