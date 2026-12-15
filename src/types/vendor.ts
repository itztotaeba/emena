export interface Vendor {
  id: string;
  name: string;
  type: 'All-in' | 'Satuan';
  category: string;
  contact: string | null;
  contact_wa: string | null;
  email: string | null;
  address: string | null;
  deal_price: number;
  dp_amount: number;
  due_date_dp: string | null;
  due_date_final: string | null;
  contract_status: 'Belum Kontrak' | 'Sudah DP' | 'Lunas';
  notes: string | null;
  rating: number | null;
  review: string | null;
  checklist: Record<string, { checked: boolean; notes?: string }>;
  custom_checklist: Array<{ id: string; question: string; description?: string }>;
  photos: string[];
  group_label: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string | null;
}
