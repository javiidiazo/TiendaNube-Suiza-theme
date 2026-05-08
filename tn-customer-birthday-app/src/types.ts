export type TokenRecord = {
  access_token: string;
  scope: string;
  user_id: number;
  created_at: string;
};

export type SaveBirthdayPayload = {
  storeId: number;
  customerId?: number | null;
  email?: string | null;
  birthday: string;
};

export type CustomerCustomField = {
  id: string;
  name: string;
  description: string | null;
  value_type: "text_list" | "text" | "numeric" | "date";
  owner_resource: "customer";
  read_only: boolean;
  value?: string | null;
};

