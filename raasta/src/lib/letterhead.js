export const LETTERHEAD = {
  company: 'SAI ASHOK TRANSPORT CO.',
  gstin: '07AFVFS8754DIZA',
  phones: '9811094778, 9811523342',
  address: 'Shop No. 5, Rajinder Market, Gokhle Market, Behind petrol Pump, Delhi 110006',
};

export const DEFAULT_COMPANY_HEADER = [
  LETTERHEAD.company,
  `GSTIN: ${LETTERHEAD.gstin}`,
  `Mob: ${LETTERHEAD.phones}`,
  LETTERHEAD.address,
].join('\n');

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
