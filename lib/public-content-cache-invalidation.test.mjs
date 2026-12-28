import assert from "node:assert/strict";
import test from "node:test";
import pg from "pg";

const LOCAL_DB_URL =
  process.env.PUBLIC_CONTENT_CACHE_TEST_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

async function withClient(fn) {
  const client = new pg.Client({ connectionString: LOCAL_DB_URL });
  try {
    await client.connect();
  } catch (error) {
    throw new Error(
      `Local Postgres is required for public cache invalidation tests: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }

  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function readState(client) {
  const { rows } = await client.query(
    `SELECT revision, invalidated_revision, last_public_change_at,
            last_success_at, last_error, in_flight_request_id, in_flight_revision
     FROM public.public_content_cache_state
     WHERE id = 1`
  );
  return rows[0];
}

async function withRolledBackChanges(client, fn) {
  await client.query("BEGIN");
  try {
    await fn();
  } finally {
    await client.query("ROLLBACK");
  }
}

test("public content cache migration objects exist", async () => {
  await withClient(async (client) => {
    const { rows } = await client.query(
      `SELECT to_regclass('public.public_content_cache_state') AS state_table,
              to_regprocedure('public.invoke_public_content_cache_revalidation()') AS invoke_fn`
    );
    assert.equal(rows[0].state_table, "public_content_cache_state");
    assert.ok(rows[0].invoke_fn);
  });
});

test("unpublished film writes do not bump public cache revision", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      const before = await readState(client);
      const insert = await client.query(
        `INSERT INTO public.films (title, catalog_visible, media_type)
         VALUES ('Cache Hidden Insert', false, 'animation')
         RETURNING id`
      );
      const filmId = insert.rows[0].id;

      await client.query(
        `UPDATE public.films
         SET synopsis = 'prep only', moods = ARRAY['quiet']
         WHERE id = $1`,
        [filmId]
      );
      await client.query(`DELETE FROM public.films WHERE id = $1`, [filmId]);

      const after = await readState(client);
      assert.equal(Number(after.revision), Number(before.revision));
    });
  });
});

test("publish, public card edit, unpublish, and delete bump revision", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      const before = await readState(client);
      const insert = await client.query(
        `INSERT INTO public.films (title, catalog_visible, media_type)
         VALUES ('Cache Hidden Then Public', false, 'animation')
         RETURNING id`
      );
      const filmId = insert.rows[0].id;
      assert.equal(
        Number((await readState(client)).revision),
        Number(before.revision)
      );

      await client.query(
        `UPDATE public.films SET catalog_visible = true WHERE id = $1`,
        [filmId]
      );
      const afterPublish = await readState(client);
      assert.equal(Number(afterPublish.revision), Number(before.revision) + 1);

      await client.query(
        `UPDATE public.films SET poster_url = 'https://example.com/p.jpg' WHERE id = $1`,
        [filmId]
      );
      const afterPoster = await readState(client);
      assert.equal(Number(afterPoster.revision), Number(before.revision) + 2);

      await client.query(
        `UPDATE public.films SET moods = ARRAY['tender'] WHERE id = $1`,
        [filmId]
      );
      const afterMoods = await readState(client);
      assert.equal(Number(afterMoods.revision), Number(before.revision) + 2);

      await client.query(
        `UPDATE public.films SET catalog_visible = false WHERE id = $1`,
        [filmId]
      );
      const afterUnpublish = await readState(client);
      assert.equal(Number(afterUnpublish.revision), Number(before.revision) + 3);

      await client.query(
        `UPDATE public.films SET catalog_visible = true WHERE id = $1`,
        [filmId]
      );
      await client.query(`DELETE FROM public.films WHERE id = $1`, [filmId]);
      const afterDelete = await readState(client);
      assert.equal(Number(afterDelete.revision), Number(before.revision) + 5);
    });
  });
});

test("personal ratings do not bump public cache revision", async () => {
  await withClient(async (client) => {
    const ratingsTable = await client.query(
      `SELECT to_regclass('public.film_ratings') AS table_name`
    );
    if (!ratingsTable.rows[0].table_name) {
      return;
    }

    await withRolledBackChanges(client, async () => {
      const film = await client.query(
        `SELECT id FROM public.films WHERE catalog_visible = true LIMIT 1`
      );
      const profile = await client.query(`SELECT id FROM public.profiles LIMIT 1`);
      if (!film.rows[0] || !profile.rows[0]) {
        return;
      }

      const before = await readState(client);
      await client.query(
        `INSERT INTO public.film_ratings (profile_id, film_id, rating)
         VALUES ($1, $2, 8)
         ON CONFLICT (profile_id, film_id)
         DO UPDATE SET rating = EXCLUDED.rating`,
        [profile.rows[0].id, film.rows[0].id]
      );
      const after = await readState(client);
      assert.equal(Number(after.revision), Number(before.revision));
    });
  });
});

test("idle invoke does not queue an HTTP invalidation", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = invalidated_revision,
             in_flight_request_id = NULL,
             in_flight_revision = NULL,
             in_flight_started_at = NULL
         WHERE id = 1`
      );

      const { rows } = await client.query(
        `SELECT public.invoke_public_content_cache_revalidation() AS request_id`
      );
      assert.equal(rows[0].request_id, null);

      const state = await readState(client);
      assert.equal(state.in_flight_request_id, null);
    });
  });
});

test("debounce skips invalidation immediately after a public change", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = invalidated_revision + 1,
             last_public_change_at = now(),
             in_flight_request_id = NULL,
             in_flight_revision = NULL,
             in_flight_started_at = NULL
         WHERE id = 1`
      );

      const { rows } = await client.query(
        `SELECT public.invoke_public_content_cache_revalidation() AS request_id`
      );
      assert.equal(rows[0].request_id, null);
      const state = await readState(client);
      assert.equal(state.in_flight_request_id, null);
    });
  });
});

test("in-flight invalidation is not duplicated", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = 8,
             invalidated_revision = 7,
             last_public_change_at = now() - interval '2 minutes',
             in_flight_request_id = 900003,
             in_flight_revision = 8,
             in_flight_started_at = now()
         WHERE id = 1`
      );

      const { rows } = await client.query(
        `SELECT public.invoke_public_content_cache_revalidation() AS request_id`
      );
      assert.equal(rows[0].request_id, null);
      const state = await readState(client);
      assert.equal(Number(state.in_flight_request_id), 900003);
    });
  });
});

test("successful pg_net response confirms only the in-flight revision", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = 11,
             invalidated_revision = 9,
             in_flight_request_id = 900001,
             in_flight_revision = 10,
             in_flight_started_at = now(),
             last_error = 'previous failure'
         WHERE id = 1`
      );

      await client.query(`DELETE FROM net._http_response WHERE id = 900001`);
      await client.query(
        `INSERT INTO net._http_response (id, status_code, timed_out, created)
         VALUES (900001, 200, false, now())`
      );

      const stillInFlight = await client.query(
        `SELECT public.settle_public_content_cache_invalidation() AS in_flight`
      );
      assert.equal(stillInFlight.rows[0].in_flight, false);

      const state = await readState(client);
      assert.equal(Number(state.invalidated_revision), 10);
      assert.equal(Number(state.revision), 11);
      assert.equal(state.in_flight_request_id, null);
      assert.equal(state.last_error, null);
      assert.ok(state.last_success_at);
    });
  });
});

test("visible insert and unpublished festival rows follow public visibility", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      const before = await readState(client);
      const hidden = await client.query(
        `INSERT INTO public.films (title, catalog_visible, media_type)
         VALUES ('Cache Hidden Recognition Host', false, 'animation')
         RETURNING id`
      );
      const hiddenId = hidden.rows[0].id;

      await client.query(
        `INSERT INTO public.film_festival_recognitions (
           film_id, festival_name, normalized_festival_name,
           recognition_type, dedupe_key
         ) VALUES ($1, 'Annecy', 'annecy', 'award', $2)`,
        [hiddenId, `cache-hidden-${hiddenId}`]
      );
      await client.query(
        `INSERT INTO public.film_festival_claims (
           film_id, raw_festival_name, recognition_type, source_type,
           claim_status, discovery_source, dedupe_key
         ) VALUES ($1, 'Annecy', 'award', 'official', 'confirmed', 'test', $2)`,
        [hiddenId, `cache-hidden-claim-${hiddenId}`]
      );
      assert.equal(
        Number((await readState(client)).revision),
        Number(before.revision)
      );

      const visible = await client.query(
        `INSERT INTO public.films (title, catalog_visible, media_type)
         VALUES ('Cache Visible Insert', true, 'animation')
         RETURNING id`
      );
      const visibleId = visible.rows[0].id;
      const afterVisibleInsert = await readState(client);
      assert.equal(
        Number(afterVisibleInsert.revision),
        Number(before.revision) + 1
      );

      await client.query(
        `INSERT INTO public.film_festival_recognitions (
           film_id, festival_name, normalized_festival_name,
           recognition_type, dedupe_key
         ) VALUES ($1, 'Annecy', 'annecy', 'award', $2)`,
        [visibleId, `cache-visible-${visibleId}`]
      );
      const afterRecognition = await readState(client);
      assert.equal(
        Number(afterRecognition.revision),
        Number(before.revision) + 2
      );

      await client.query(
        `INSERT INTO public.film_release_batches (film_ids, candidate_ids, queue_ids)
         VALUES (ARRAY[$1::uuid], ARRAY[]::uuid[], ARRAY[]::uuid[])`,
        [visibleId]
      );
      const afterBatch = await readState(client);
      assert.equal(Number(afterBatch.revision), Number(before.revision) + 3);
    });
  });
});

test("queueing invalidation does not confirm the revision before the HTTP result", async () => {
  await withClient(async (client) => {
    const previousSecrets = await client.query(
      `SELECT name FROM vault.secrets
       WHERE name IN (
         'animationpre_public_content_revalidate_url',
         'animationpre_public_content_revalidate_secret'
       )`
    );
    const createdSecrets = previousSecrets.rows.length === 0;
    if (createdSecrets) {
      await client.query(
        `SELECT vault.create_secret(
           'http://127.0.0.1:9/revalidate-public-cache',
           'animationpre_public_content_revalidate_url',
           'local invalidation test url'
         )`
      );
      await client.query(
        `SELECT vault.create_secret(
           'local-invalidation-test-secret',
           'animationpre_public_content_revalidate_secret',
           'local invalidation test secret'
         )`
      );
    }

    const before = await readState(client);
    try {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = invalidated_revision + 1,
             last_public_change_at = now() - interval '2 minutes',
             in_flight_request_id = NULL,
             in_flight_revision = NULL,
             in_flight_started_at = NULL,
             last_error = NULL
         WHERE id = 1`
      );

      const queued = await client.query(
        `SELECT public.invoke_public_content_cache_revalidation() AS request_id`
      );
      assert.ok(queued.rows[0].request_id);

      const afterQueue = await readState(client);
      assert.equal(
        Number(afterQueue.invalidated_revision),
        Number(before.invalidated_revision)
      );
      assert.equal(
        Number(afterQueue.in_flight_request_id),
        Number(queued.rows[0].request_id)
      );
      assert.equal(
        Number(afterQueue.in_flight_revision),
        Number(afterQueue.revision)
      );

      const duplicate = await client.query(
        `SELECT public.invoke_public_content_cache_revalidation() AS request_id`
      );
      const afterDuplicate = await readState(client);
      assert.equal(
        Number(afterDuplicate.invalidated_revision),
        Number(before.invalidated_revision)
      );
      if (afterQueue.in_flight_request_id != null && duplicate.rows[0].request_id == null) {
        assert.equal(
          Number(afterDuplicate.in_flight_request_id),
          Number(queued.rows[0].request_id)
        );
      } else {
        // A fast pg_net failure may settle before the second tick; retry is allowed,
        // confirming the revision is not.
        assert.ok(
          duplicate.rows[0].request_id == null ||
            Number(duplicate.rows[0].request_id) !== Number(queued.rows[0].request_id)
        );
      }
    } finally {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = $1,
             invalidated_revision = $2,
             last_public_change_at = $3,
             last_success_at = $4,
             last_error = $5,
             in_flight_request_id = NULL,
             in_flight_revision = NULL,
             in_flight_started_at = NULL
         WHERE id = 1`,
        [
          before.revision,
          before.invalidated_revision,
          before.last_public_change_at,
          before.last_success_at,
          before.last_error,
        ]
      );
      if (createdSecrets) {
        await client.query(
          `DELETE FROM vault.secrets
           WHERE name IN (
             'animationpre_public_content_revalidate_url',
             'animationpre_public_content_revalidate_secret'
           )`
        );
      }
    }
  });
});

test("failed invalidation can be retried without confirming the pending revision", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = 6,
             invalidated_revision = 5,
             last_public_change_at = now() - interval '2 minutes',
             in_flight_request_id = 900004,
             in_flight_revision = 6,
             in_flight_started_at = now(),
             last_error = NULL
         WHERE id = 1`
      );

      await client.query(`DELETE FROM net._http_response WHERE id = 900004`);
      await client.query(
        `INSERT INTO net._http_response (id, status_code, timed_out, error_msg, created)
         VALUES (900004, 503, false, 'temporary upstream failure', now())`
      );

      await client.query(`SELECT public.settle_public_content_cache_invalidation()`);
      const failed = await readState(client);
      assert.equal(Number(failed.invalidated_revision), 5);
      assert.equal(failed.in_flight_request_id, null);
      assert.match(String(failed.last_error), /temporary upstream failure|HTTP 503/);

      await client.query(
        `UPDATE public.public_content_cache_state
         SET in_flight_request_id = 900005,
             in_flight_revision = 6,
             in_flight_started_at = now()
         WHERE id = 1`
      );
      await client.query(`DELETE FROM net._http_response WHERE id = 900005`);
      await client.query(
        `INSERT INTO net._http_response (id, status_code, timed_out, created)
         VALUES (900005, 200, false, now())`
      );
      await client.query(`SELECT public.settle_public_content_cache_invalidation()`);

      const retried = await readState(client);
      assert.equal(Number(retried.invalidated_revision), 6);
      assert.equal(retried.in_flight_request_id, null);
      assert.equal(retried.last_error, null);
      assert.ok(retried.last_success_at);
    });
  });
});

test("idle invoke does not enqueue a pg_net request", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = invalidated_revision,
             in_flight_request_id = NULL,
             in_flight_revision = NULL,
             in_flight_started_at = NULL
         WHERE id = 1`
      );
      const before = await client.query(
        `SELECT count(*)::int AS n FROM net.http_request_queue`
      );
      const invoked = await client.query(
        `SELECT public.invoke_public_content_cache_revalidation() AS request_id`
      );
      const after = await client.query(
        `SELECT count(*)::int AS n FROM net.http_request_queue`
      );
      assert.equal(invoked.rows[0].request_id, null);
      assert.equal(after.rows[0].n, before.rows[0].n);
    });
  });
});

test("failed pg_net response keeps the revision pending and records the error", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = 4,
             invalidated_revision = 3,
             in_flight_request_id = 900002,
             in_flight_revision = 4,
             in_flight_started_at = now(),
             last_error = NULL
         WHERE id = 1`
      );

      await client.query(`DELETE FROM net._http_response WHERE id = 900002`);
      await client.query(
        `INSERT INTO net._http_response (id, status_code, timed_out, error_msg, created)
         VALUES (900002, 500, false, 'upstream failed', now())`
      );

      await client.query(`SELECT public.settle_public_content_cache_invalidation()`);

      const state = await readState(client);
      assert.equal(Number(state.invalidated_revision), 3);
      assert.equal(Number(state.revision), 4);
      assert.equal(state.in_flight_request_id, null);
      assert.match(String(state.last_error), /upstream failed|HTTP 500/);
    });
  });
});

test("missing pg_net response stays in flight until the wait timeout", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = 8,
             invalidated_revision = 7,
             in_flight_request_id = 900090,
             in_flight_revision = 8,
             in_flight_started_at = now(),
             last_error = NULL
         WHERE id = 1`
      );
      await client.query(`DELETE FROM net._http_response WHERE id = 900090`);

      const pending = await client.query(
        `SELECT public.settle_public_content_cache_invalidation() AS still_in_flight`
      );
      const state = await readState(client);
      assert.equal(pending.rows[0].still_in_flight, true);
      assert.equal(Number(state.in_flight_request_id), 900090);
      assert.equal(Number(state.invalidated_revision), 7);
    });
  });
});

test("missing pg_net response times out and leaves the revision pending", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = 8,
             invalidated_revision = 7,
             last_public_change_at = now() - interval '3 minutes',
             in_flight_request_id = 900091,
             in_flight_revision = 8,
             in_flight_started_at = now() - interval '91 seconds',
             last_error = NULL
         WHERE id = 1`
      );
      await client.query(`DELETE FROM net._http_response WHERE id = 900091`);

      const settled = await client.query(
        `SELECT public.settle_public_content_cache_invalidation() AS still_in_flight`
      );
      const state = await readState(client);
      assert.equal(settled.rows[0].still_in_flight, false);
      assert.equal(state.in_flight_request_id, null);
      assert.equal(Number(state.invalidated_revision), 7);
      assert.equal(Number(state.revision), 8);
      assert.match(String(state.last_error), /timed out waiting for pg_net response/);
    });
  });
});

test("timed-out pg_net response keeps the revision pending", async () => {
  await withClient(async (client) => {
    await withRolledBackChanges(client, async () => {
      await client.query(
        `UPDATE public.public_content_cache_state
         SET revision = 9,
             invalidated_revision = 8,
             in_flight_request_id = 900092,
             in_flight_revision = 9,
             in_flight_started_at = now() - interval '20 seconds',
             last_error = NULL
         WHERE id = 1`
      );
      await client.query(`DELETE FROM net._http_response WHERE id = 900092`);
      await client.query(
        `INSERT INTO net._http_response (id, status_code, timed_out, error_msg, created)
         VALUES (900092, NULL, true, 'Timeout was reached', now())`
      );

      await client.query(`SELECT public.settle_public_content_cache_invalidation()`);
      const state = await readState(client);
      assert.equal(Number(state.invalidated_revision), 8);
      assert.equal(state.in_flight_request_id, null);
      assert.match(String(state.last_error), /Timeout was reached/);
    });
  });
});
