import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function printResult(name, ok, detail) {
  const tag = ok ? "[PASS]" : "[FAIL]";
  const suffix = detail ? ` - ${detail}` : "";
  console.log(`${tag} ${name}${suffix}`);
}

async function main() {
  loadEnvFile(path.resolve(process.cwd(), ".env.local"));
  loadEnvFile(path.resolve(process.cwd(), ".env"));

  const requiredVars = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "ADMIN_EMAIL",
  ];

  let hasFailure = false;

  for (const key of requiredVars) {
    const ok = Boolean(process.env[key] && process.env[key].trim().length > 0);
    printResult(`env:${key}`, ok, ok ? "configured" : "missing");
    if (!ok) {
      hasFailure = true;
    }
  }

  if (hasFailure) {
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  for (const table of ["authors", "posts"]) {
    const { error } = await supabase.from(table).select("id").limit(1);
    const ok = !error;
    printResult(`table:${table}`, ok, error ? error.message : "reachable");
    if (!ok) {
      hasFailure = true;
    }
  }

  const { data: bucket, error: bucketError } = await supabase.storage.getBucket(
    "blog-media"
  );
  const bucketOk = Boolean(!bucketError && bucket && bucket.public === true);
  printResult(
    "storage:blog-media",
    bucketOk,
    bucketError
      ? bucketError.message
      : bucket?.public
        ? "public bucket ready"
        : "bucket is not public"
  );
  if (!bucketOk) {
    hasFailure = true;
  }

  const { error: searchError } = await supabase.rpc("search_posts", {
    search_query: "healthcheck",
  });
  const searchOk = !searchError;
  printResult(
    "rpc:search_posts",
    searchOk,
    searchError ? searchError.message : "available"
  );
  if (!searchOk) {
    hasFailure = true;
  }

  const { error: viewError } = await supabase.rpc("increment_view", {
    post_id: "00000000-0000-0000-0000-000000000000",
  });
  const viewOk = !viewError;
  printResult(
    "rpc:increment_view",
    viewOk,
    viewError ? viewError.message : "available"
  );
  if (!viewOk) {
    hasFailure = true;
  }

  if (hasFailure) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
