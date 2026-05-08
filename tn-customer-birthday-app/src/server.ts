import "dotenv/config";

import express from "express";
import path from "node:path";

import { findCustomerIdByEmail, getCustomerBirthday, saveCustomerBirthday } from "./nuvemshop-api.js";
import { getToken, saveToken } from "./token-store.js";
import type { SaveBirthdayPayload, TokenRecord } from "./types.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const APP_URL = process.env.APP_URL;
const REDIRECT_PATH = process.env.REDIRECT_PATH ?? "/oauth/callback";
const APP_ID = process.env.APP_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const AUTH_BASE_URL = process.env.AUTH_BASE_URL ?? "https://www.tiendanube.com";

app.use(express.json());
app.use(express.static(path.resolve(process.cwd(), "dist/public")));

function requireEnv(name: string, value?: string): string {
  if (!value) {
    throw new Error(`Falta configurar ${name} en .env`);
  }
  return value;
}

function normalizeBirthday(input: string): string {
  const trimmed = input.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return trimmed;
  }
  const latamMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (latamMatch) {
    const [, day, month, year] = latamMatch;
    return `${year}-${month}-${day}`;
  }
  throw new Error("La fecha debe estar en formato YYYY-MM-DD o DD/MM/AAAA");
}

function getRedirectUri(): string {
  const appUrl = requireEnv("APP_URL", APP_URL);
  return new URL(REDIRECT_PATH, appUrl).toString();
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/install", (_req, res) => {
  const appId = requireEnv("APP_ID", APP_ID);
  const installUrl = new URL(`${AUTH_BASE_URL}/apps/${appId}/authorize`);
  installUrl.searchParams.set("redirect_uri", getRedirectUri());
  res.redirect(installUrl.toString());
});

app.get("/oauth/callback", async (req, res) => {
  try {
    const code = String(req.query.code ?? "");
    const clientId = requireEnv("APP_ID", APP_ID);
    const clientSecret = requireEnv("CLIENT_SECRET", CLIENT_SECRET);
    const redirectUri = getRedirectUri();
    if (!code) {
      res.status(400).send("Falta ?code en la URL de callback.");
      return;
    }

    const response = await fetch(`${AUTH_BASE_URL}/apps/authorize/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      res.status(500).send(`No se pudo generar el access token: ${body}`);
      return;
    }

    const token = (await response.json()) as {
      access_token: string;
      scope: string;
      user_id: number;
    };

    const record: TokenRecord = {
      ...token,
      created_at: new Date().toISOString(),
    };

    await saveToken(record);
    res.send(
      `Aplicación conectada a la tienda ${record.user_id}. Token guardado en data/tokens.json.`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).send(message);
  }
});

app.get("/api/customer-birthday", async (req, res) => {
  try {
    const storeId = Number(req.query.storeId);
    const customerId = Number(req.query.customerId);
    if (!Number.isFinite(storeId) || !Number.isFinite(customerId)) {
      res.status(400).json({ error: "storeId y customerId son obligatorios." });
      return;
    }
    const token = await getToken(storeId);
    if (!token) {
      res.status(404).json({ error: `No hay token guardado para la tienda ${storeId}.` });
      return;
    }
    const value = await getCustomerBirthday(storeId, token.access_token, customerId);
    res.json({ value });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ error: message });
  }
});

app.post("/api/customer-birthday", async (req, res) => {
  try {
    const payload = req.body as SaveBirthdayPayload;
    if (!payload?.storeId || !payload?.birthday) {
      res.status(400).json({ error: "storeId y birthday son obligatorios." });
      return;
    }

    const token = await getToken(payload.storeId);
    if (!token) {
      res.status(404).json({ error: `No hay token guardado para la tienda ${payload.storeId}.` });
      return;
    }

    const birthday = normalizeBirthday(payload.birthday);
    let customerId = payload.customerId ?? null;

    if (!customerId && payload.email) {
      customerId = await findCustomerIdByEmail(payload.storeId, token.access_token, payload.email);
    }

    if (!customerId) {
      res.status(409).json({
        error:
          "No se pudo identificar al cliente todavía. Probá completar el email primero y volver a guardar.",
      });
      return;
    }

    await saveCustomerBirthday(payload.storeId, token.access_token, customerId, birthday);
    res.json({ ok: true, customerId, birthday });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    res.status(500).json({ error: message });
  }
});

app.get("*", (_req, res) => {
  res.type("html").send(`
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>TN Customer Birthday App</title>
      </head>
      <body>
        <h1>TN Customer Birthday App</h1>
        <p>La app está levantada.</p>
        <ul>
          <li><a href="/health">/health</a></li>
          <li><a href="/worker.js">/worker.js</a></li>
          <li><a href="/install">/install</a></li>
        </ul>
      </body>
    </html>
  `);
});

app.listen(port, () => {
  console.log(`TN Birthday app listening on http://localhost:${port}`);
});
