// Lay men and women who may serve on the Finance Council: "truly expert in financial affairs and civil law, outstanding
// in integrity" (c. 492 §1). Fictional people. `caution`: -1 bold to +1 cautious; `independence`: 0 deferential to 1
// independent. `starting`: on the council your predecessor left you.

export interface CouncilLay {
  id: string;
  name: string;
  credentials: string;
  about: string;
  caution: number;
  independence: number;
  starting?: boolean;
}

export const FINANCE_CANDIDATES: CouncilLay[] = [
  { id: 'fc-adeyemi', name: 'Grace Adeyemi', credentials: 'CPA', about: 'Partner at an accounting firm; audits hospitals and universities.', caution: 0.5, independence: 0.8, starting: true },
  { id: 'fc-mcnulty', name: 'Patrick McNulty', credentials: 'JD', about: 'Real-estate lawyer; has drafted half the church leases in the city.', caution: 0.1, independence: 0.4, starting: true },
  { id: 'fc-castillo', name: 'Elena Castillo', credentials: 'MBA', about: 'Chief financial officer of a regional bank.', caution: 0.3, independence: 0.6, starting: true },
  { id: 'fc-brandt', name: 'Walter Brandt', credentials: 'PE', about: 'Retired general contractor; built three churches and a hospital wing.', caution: -0.5, independence: 0.3, starting: true },
  { id: 'fc-oconnell', name: 'Margaret O’Connell', credentials: 'CFA', about: 'Manages a family foundation’s endowment; a generous benefactor herself.', caution: -0.2, independence: 0.2, starting: true },
  { id: 'fc-nakamura', name: 'Kenji Nakamura', credentials: 'CPA, JD', about: 'Tax attorney for nonprofits; reads every footnote.', caution: 0.7, independence: 0.9 },
  { id: 'fc-dubois', name: 'Claire Dubois', credentials: 'JD', about: 'Former judge of the state appeals court.', caution: 0.4, independence: 0.95 },
  { id: 'fc-kowalski', name: 'Stanley Kowalski', credentials: 'MBA', about: 'Ran a manufacturing company; likes a bold plan with a firm budget.', caution: -0.3, independence: 0.5 },
  { id: 'fc-hughes', name: 'Bernadette Hughes', credentials: 'CPA', about: 'Retired diocesan auditor; loyal to every archbishop she has served.', caution: 0.2, independence: 0.1 },
  { id: 'fc-ramirez', name: 'Antonio Ramírez', credentials: 'MBA', about: 'Developer of affordable housing; sees what a property can become.', caution: -0.6, independence: 0.4 },
];
