/** @jsxImportSource @tiendanube/nube-sdk-jsx */

import type { NubeSDK, NubeSDKState } from "@tiendanube/nube-sdk-types";
import { Box, Button, Field, Text } from "@tiendanube/nube-sdk-jsx";

declare const __API_BASE_URL__: string;

const SLOT = "after_billing_form";

type UIStatus =
  | { kind: "idle"; message?: string }
  | { kind: "saving"; message: string }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

let currentInput = "";
let status: UIStatus = { kind: "idle", message: "Completá la fecha y guardala." };
let lastLoadedCustomerKey = "";

function normalizeBirthday(input: string): string | null {
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const [, day, month, year] = match;
  return `${year}-${month}-${day}`;
}

function formatBirthdayForInput(isoDate: string | null): string {
  if (!isoDate) {
    return "";
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [year, month, day] = isoDate.split("-");
    return `${day}/${month}/${year}`;
  }
  return isoDate;
}

function customerKey(state: Readonly<NubeSDKState>): string {
  const storeId = state.store.id ?? "";
  const customerId = state.customer?.id ?? "";
  const email = state.customer?.contact?.email ?? "";
  return `${storeId}:${customerId}:${email}`;
}

async function loadExistingBirthday(state: Readonly<NubeSDKState>): Promise<void> {
  const customerId = state.customer?.id;
  if (!customerId) {
    return;
  }
  const key = customerKey(state);
  if (key === lastLoadedCustomerKey) {
    return;
  }
  lastLoadedCustomerKey = key;
  const url = new URL("/api/customer-birthday", __API_BASE_URL__);
  url.searchParams.set("storeId", String(state.store.id));
  url.searchParams.set("customerId", String(customerId));
  try {
    const response = await fetch(url.toString());
    if (!response.ok) {
      return;
    }
    const data = (await response.json()) as { value?: string | null };
    if (data.value) {
      currentInput = formatBirthdayForInput(data.value);
      status = { kind: "idle", message: "Fecha ya cargada." };
    }
  } catch {
    // No interrumpir el checkout por fallos de red.
  }
}

async function saveBirthday(state: Readonly<NubeSDKState>, nube: NubeSDK): Promise<void> {
  const normalized = normalizeBirthday(currentInput);
  if (!normalized) {
    status = { kind: "error", message: "Usá DD/MM/AAAA o YYYY-MM-DD." };
    render(nube, state);
    return;
  }

  status = { kind: "saving", message: "Guardando fecha de nacimiento..." };
  render(nube, state);

  try {
    const response = await fetch(new URL("/api/customer-birthday", __API_BASE_URL__).toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeId: state.store.id,
        customerId: state.customer?.id ?? null,
        email: state.customer?.contact?.email ?? null,
        birthday: normalized,
      }),
    });

    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? "No se pudo guardar la fecha.");
    }

    currentInput = formatBirthdayForInput(normalized);
    status = { kind: "success", message: "Fecha de nacimiento guardada." };
    render(nube, state);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo guardar la fecha.";
    status = { kind: "error", message };
    render(nube, state);
  }
}

function render(nube: NubeSDK, state: Readonly<NubeSDKState>): void {
  const hasIdentity = Boolean(state.customer?.id || state.customer?.contact?.email);
  const canSave = Boolean(normalizeBirthday(currentInput)) && hasIdentity;

  nube.render(SLOT, [
    <Box key="birthday-field">
      <Text heading={4}>Fecha de nacimiento</Text>
      <Field
        id="customer-birthday"
        name="customer-birthday"
        label="Fecha de nacimiento"
        value={currentInput}
        onChange={(event) => {
          currentInput = event.value ?? "";
        }}
        onBlur={(event) => {
          currentInput = event.value ?? "";
        }}
      />
      <Text>Ingresala como DD/MM/AAAA.</Text>
      <Text>La guardamos automáticamente en el perfil del cliente.</Text>
      {!hasIdentity ? (
        <Text>Primero completá el email del cliente para poder asociar la fecha.</Text>
      ) : null}
      <Button
        id="save-customer-birthday"
        disabled={!canSave || status.kind === "saving"}
        onClick={() => {
          void saveBirthday(state, nube);
        }}
      >
        {status.kind === "saving" ? "Guardando..." : "Guardar fecha"}
      </Button>
      {status.message ? <Text>{status.message}</Text> : null}
    </Box>,
  ]);
}

export function App(nube: NubeSDK): void {
  const initialState = nube.getState();
  render(nube, initialState);
  void loadExistingBirthday(initialState).then(() => render(nube, nube.getState()));

  nube.on("checkout:ready", (state) => {
    render(nube, state);
    void loadExistingBirthday(state).then(() => render(nube, nube.getState()));
  });

  nube.on("customer:update", (state) => {
    render(nube, state);
    void loadExistingBirthday(state).then(() => render(nube, nube.getState()));
  });
}
