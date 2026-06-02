export interface PublicHoliday {
  id: string;
  date: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicHolidayFormData = Pick<PublicHoliday, 'date' | 'name'>;
