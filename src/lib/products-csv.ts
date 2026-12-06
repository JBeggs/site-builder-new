export const PRODUCT_CSV_HEADERS = [
  'name',
  'price',
  'description',
  'category_slug',
  'stock_quantity',
  'sku',
  'status',
] as const;

export type ProductCsvRow = {
  name: string;
  price: string;
  description: string;
  category_slug: string;
  stock_quantity: string;
  sku: string;
  status: string;
};

export function productCsvTemplate(): string {
  const header = PRODUCT_CSV_HEADERS.join(',');
  const example =
    'Sample Product,99.99,A short description,sample-category,10,SKU-001,active';
  return `${header}\n${example}\n`;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  result.push(current.trim());
  return result;
}

export function parseProductCsv(text: string): ProductCsvRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const rows: ProductCsvRow[] = [];
  const startIdx = lines[0].toLowerCase().startsWith('name') ? 1 : 0;

  for (let i = startIdx; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    rows.push({
      name: cols[0] || '',
      price: cols[1] || '',
      description: cols[2] || '',
      category_slug: cols[3] || '',
      stock_quantity: cols[4] || '',
      sku: cols[5] || '',
      status: cols[6] || 'active',
    });
  }
  return rows;
}