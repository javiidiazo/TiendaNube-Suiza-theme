import type { CustomerCustomField } from "./types.js";

const API_BASE_URL = process.env.API_BASE_URL ?? "https://api.tiendanube.com/2025-03";
const USER_AGENT = process.env.USER_AGENT ?? "TN Birthday App (dev@example.com)";
const CUSTOM_FIELD_NAME = process.env.CUSTOM_FIELD_NAME ?? "Fecha de nacimiento";
const CUSTOM_FIELD_DESCRIPTION =
  process.env.CUSTOM_FIELD_DESCRIPTION ?? "Fecha de nacimiento del cliente";
const CREATE_CUSTOM_FIELD_IF_MISSING =
  (process.env.CREATE_CUSTOM_FIELD_IF_MISSING ?? "false").toLowerCase() === "true";

function apiUrl(storeId: number, pathname: string, search?: URLSearchParams): string {
  const base = `${API_BASE_URL}/${storeId}${pathname}`;
  return search ? `${base}?${search.toString()}` : base;
}

async function apiFetch<T>(
  storeId: number,
  token: string,
  pathname: string,
  init: RequestInit = {},
  search?: URLSearchParams,
): Promise<T> {
  const response = await fetch(apiUrl(storeId, pathname, search), {
    ...init,
    headers: {
      Authentication: `bearer ${token}`,
      "User-Agent": USER_AGENT,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`${response.status} ${response.statusText}: ${body}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
}

export async function findCustomerIdByEmail(
  storeId: number,
  token: string,
  email: string,
): Promise<number | null> {
  const search = new URLSearchParams({ email, fields: "id,email" });
  const customers = await apiFetch<Array<{ id: number; email: string }>>(
    storeId,
    token,
    "/customers",
    {},
    search,
  );
  return customers[0]?.id ?? null;
}

export async function listCustomerCustomFields(
  storeId: number,
  token: string,
): Promise<CustomerCustomField[]> {
  return apiFetch<CustomerCustomField[]>(storeId, token, "/customers/custom-fields");
}

export async function createBirthdayCustomField(
  storeId: number,
  token: string,
): Promise<CustomerCustomField> {
  return apiFetch<CustomerCustomField>(storeId, token, "/customers/custom-fields", {
    method: "POST",
    body: JSON.stringify({
      name: CUSTOM_FIELD_NAME,
      description: CUSTOM_FIELD_DESCRIPTION,
      value_type: "date",
      read_only: false,
      values: [],
    }),
  });
}

export async function getBirthdayCustomFieldId(storeId: number, token: string): Promise<string> {
  const fields = await listCustomerCustomFields(storeId, token);
  const existing = fields.find((field) => field.name === CUSTOM_FIELD_NAME);
  if (existing) {
    return existing.id;
  }
  if (!CREATE_CUSTOM_FIELD_IF_MISSING) {
    throw new Error(
      `No se encontró el campo personalizado "${CUSTOM_FIELD_NAME}" en la tienda ${storeId}.`,
    );
  }
  const created = await createBirthdayCustomField(storeId, token);
  return created.id;
}

export async function getCustomerBirthday(
  storeId: number,
  token: string,
  customerId: number,
): Promise<string | null> {
  const fields = await apiFetch<CustomerCustomField[]>(
    storeId,
    token,
    `/customers/${customerId}/custom-fields`,
  );
  const birthdayField = fields.find((field) => field.name === CUSTOM_FIELD_NAME);
  return birthdayField?.value ?? null;
}

export async function saveCustomerBirthday(
  storeId: number,
  token: string,
  customerId: number,
  birthday: string,
): Promise<void> {
  const fieldId = await getBirthdayCustomFieldId(storeId, token);
  await apiFetch(
    storeId,
    token,
    `/customers/${customerId}/custom-fields/values`,
    {
      method: "PUT",
      body: JSON.stringify([
        {
          id: fieldId,
          value: birthday,
        },
      ]),
    },
  );
}
