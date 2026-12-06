// Collection filters <-> URL query string <-> /api/product/search parameters.
export const PAGE_SIZE = 12;
export const CATEGORIES = ['Men', 'Women', 'Kids'];
export const SUB_CATEGORIES = ['Topwear', 'Bottomwear', 'Winterwear'];
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
export const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
];

const list = (value, allowed) =>
  (value ? value.split(',') : []).map((v) => v.trim()).filter((v) => v && (!allowed || allowed.includes(v)));
const price = (value) => (value !== null && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 ? String(Number(value)) : '');

export const emptyFilters = {
  q: '', category: [], subCategory: [], sizes: [], minPrice: '', maxPrice: '',
  inStock: false, bestseller: false, sort: 'newest', page: 1,
};

export function parseFilters(params) {
  const sort = params.get('sort');
  const page = parseInt(params.get('page'), 10);
  return {
    q: (params.get('q') || '').slice(0, 80),
    category: list(params.get('category'), CATEGORIES),
    subCategory: list(params.get('subCategory'), SUB_CATEGORIES),
    sizes: list(params.get('sizes'), SIZES),
    minPrice: price(params.get('minPrice')),
    maxPrice: price(params.get('maxPrice')),
    inStock: params.get('inStock') === 'true',
    bestseller: params.get('bestseller') === 'true',
    sort: SORTS.some((s) => s.value === sort) ? sort : 'newest',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

// Only non-default values go in the URL, so a clean /collection stays clean.
export function toSearchParams(filters, extra = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.category.length) params.set('category', filters.category.join(','));
  if (filters.subCategory.length) params.set('subCategory', filters.subCategory.join(','));
  if (filters.sizes.length) params.set('sizes', filters.sizes.join(','));
  if (filters.minPrice !== '') params.set('minPrice', filters.minPrice);
  if (filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice);
  if (filters.inStock) params.set('inStock', 'true');
  if (filters.bestseller) params.set('bestseller', 'true');
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  for (const [key, value] of Object.entries(extra)) params.set(key, String(value));
  return params;
}

export const toApiQuery = (filters) => toSearchParams(filters, { size: PAGE_SIZE }).toString();

export function activeFilterCount(filters) {
  return (
    filters.category.length + filters.subCategory.length + filters.sizes.length +
    Number(filters.minPrice !== '' || filters.maxPrice !== '') + Number(filters.inStock) + Number(filters.bestseller)
  );
}

// 1 … 4 5 [6] 7 8 … 20
export function pageWindow(page, pages, span = 1) {
  const result = [];
  let last = 0;
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= span) {
      if (n - last > 1) result.push('…');
      result.push(n);
      last = n;
    }
  }
  return result;
}
