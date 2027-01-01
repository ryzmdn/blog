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

function resolveEnv(names) {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) {
      return { name, value };
    }
  }
  return null;
}

function printResult(name, ok, detail) {
  const tag = ok ? "[PASS]" : "[FAIL]";
  const suffix = detail ? ` - ${detail}` : "";
  console.log(`${tag} ${name}${suffix}`);
}

async function main() {
  loadEnvFile(path.resolve(process.cwd(), ".env.local"));
  loadEnvFile(path.resolve(process.cwd(), ".env"));

  const urlEnv = resolveEnv(["SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"]);
  const publishableEnv = resolveEnv([
    "SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  ]);
  const secretEnv = resolveEnv([
    "SUPABASE_SECRET_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ]);
  const adminEnv = resolveEnv(["ADMIN_EMAIL"]);
  const jwksEnv = resolveEnv(["SUPABASE_JWKS_URL"]);

  let hasFailure = false;

  const checks = [
    ["env:SUPABASE_URL", urlEnv],
    ["env:SUPABASE_PUBLISHABLE_KEY", publishableEnv],
    ["env:SUPABASE_SECRET_KEY", secretEnv],
    ["env:ADMIN_EMAIL", adminEnv],
  ];

  for (const [label, resolved] of checks) {
    const ok = Boolean(resolved);
    printResult(label, ok, resolved ? `configured (${resolved.name})` : "missing");
    if (!ok) {
      hasFailure = true;
    }
  }

  printResult(
    "env:SUPABASE_JWKS_URL",
    Boolean(jwksEnv),
    jwksEnv ? "configured" : "optional / not set"
  );

  if (hasFailure || !urlEnv || !secretEnv) {
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(urlEnv.value, secretEnv.value, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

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

  const { data: schemaHealth, error: schemaError } = await supabase.rpc(
    "get_schema_health"
  );

  if (schemaError || !schemaHealth) {
    printResult(
      "schema:get_schema_health",
      false,
      schemaError
        ? `${schemaError.message} (apply supabase/migrations/0003_schema_health_rpc.sql)`
        : "empty response"
    );
    hasFailure = true;
  } else {
    const rlsAuthors = Boolean(schemaHealth.rls?.authors);
    const rlsPosts = Boolean(schemaHealth.rls?.posts);
    printResult("rls:authors", rlsAuthors, rlsAuthors ? "enabled" : "disabled");
    printResult("rls:posts", rlsPosts, rlsPosts ? "enabled" : "disabled");
    if (!rlsAuthors || !rlsPosts) {
      hasFailure = true;
    }

    const policies = Array.isArray(schemaHealth.policies)
      ? schemaHealth.policies
      : [];
    const requiredPolicies = [
      "Public can read authors",
      "Public can read published posts",
    ];
    for (const policy of requiredPolicies) {
      const exists = policies.includes(policy);
      printResult(`policy:${policy}`, exists, exists ? "present" : "missing");
      if (!exists) {
        hasFailure = true;
      }
    }

    const indexes = Array.isArray(schemaHealth.indexes)
      ? schemaHealth.indexes
      : [];
    const requiredIndexes = [
      "posts_slug_key",
      "posts_status_published_at_idx",
      "posts_search_vector_gin_idx",
    ];
    for (const indexName of requiredIndexes) {
      const exists = indexes.includes(indexName);
      printResult(`index:${indexName}`, exists, exists ? "present" : "missing");
      if (!exists) {
        hasFailure = true;
      }
    }

    const triggers = Array.isArray(schemaHealth.triggers)
      ? schemaHealth.triggers
      : [];
    const requiredTriggers = [
      "authors_set_updated_at",
      "posts_set_updated_at",
      "posts_search_vector_trigger",
    ];
    for (const triggerName of requiredTriggers) {
      const exists = triggers.includes(triggerName);
      printResult(
        `trigger:${triggerName}`,
        exists,
        exists ? "present" : "missing"
      );
      if (!exists) {
        hasFailure = true;
      }
    }
  }

  if (hasFailure) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
