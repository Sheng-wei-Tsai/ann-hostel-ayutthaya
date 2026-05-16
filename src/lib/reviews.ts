export interface Review {
  id: string
  name: string
  country: string
  rating: 5 | 4
  textKey: string  // i18n key under "reviews.items.<id>"
}

// Hand-picked reviews; text lives in messages/*.json so they can be localised.
export const REVIEWS: Review[] = [
  { id: 'r1', name: 'Sophie M.', country: 'France', rating: 5, textKey: 'r1' },
  { id: 'r2', name: 'James K.', country: 'Australia', rating: 5, textKey: 'r2' },
  { id: 'r3', name: 'Yuki T.', country: 'Japan', rating: 5, textKey: 'r3' },
  { id: 'r4', name: 'María G.', country: 'Spain', rating: 5, textKey: 'r4' },
  { id: 'r5', name: 'Lena B.', country: 'Germany', rating: 4, textKey: 'r5' },
  { id: 'r6', name: 'Tom C.', country: 'UK', rating: 5, textKey: 'r6' },
]
