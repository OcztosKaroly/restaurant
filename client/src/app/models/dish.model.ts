export interface DishIngredient {
  id: string;
  name: string;
}

export interface DishFlag {
  id: string;
  key: string;
  label: string;
  type: 'allergy' | 'sensitivity';
}

export interface DishRestaurant {
  id: string;
  name: string;
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  category: string;
  fixedPrice: number;
  prepTimeMinutes: number;
  ingredients: DishIngredient[];
  dietaryFlags: DishFlag[];
  restaurants: DishRestaurant[];
}

export interface DishListResponse {
  items: Dish[];
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  nextOffset: number;
}
