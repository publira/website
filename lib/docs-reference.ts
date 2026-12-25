import { docsRepository } from "#lib/docs-path";
import type { Guide } from "#lib/guides";

// What the reference index of a version's documentation lists: where the
// exact commands, settings, contracts, and events of Publira are written
// down. The index names the places and says nothing of what is in them, so
// a flag, a field, or an event is changed in publira/publira alone. Node runs
// `scripts/fetch-docs.ts` with this module, so it imports nothing from
// Next.js.

/** An item that leads to a guide's page, or to a section of it. */
interface GuideItem<Key extends string> {
  readonly guide: Guide;
  /** Names the item's description in the message catalogs. */
  readonly key: Key;
  readonly source?: undefined;
}

/** An item that leads to a file or a directory of the repository. */
interface SourceItem<Key extends string> {
  readonly guide?: undefined;
  readonly key: Key;
  /** The path from the repository's root. */
  readonly source: string;
}

export type ReferenceItem<Key extends string = string> =
  | GuideItem<Key>
  | SourceItem<Key>;

export interface ReferenceGroup {
  readonly items: readonly ReferenceItem[];
  readonly key: string;
}

export interface ReferenceSection {
  readonly groups: readonly ReferenceGroup[];
  readonly key: string;
}

const guide = <Key extends string>(
  key: Key,
  path: string,
  hash?: string
): GuideItem<Key> => ({ guide: { hash, slug: path.split("/") }, key });

const source = <Key extends string>(
  key: Key,
  path: string
): SourceItem<Key> => ({ key, source: path });

const installingPage = "deployments/installing";
const integrationPage = "console/api-keys-and-webhooks";

/**
 * The index, in the order it is shown. What a system outside the install
 * builds on is kept apart from what only the install's own processes call,
 * which carries no promise to anything else.
 */
export const referenceSections = [
  {
    groups: [
      {
        items: [
          source("publiractl", "server/cmd/publiractl/README.md"),
          guide("installing", installingPage, "bring-the-install-up"),
          guide("upgrading", "deployments/upgrading"),
          guide(
            "runningJobs",
            "operations/scheduled-jobs",
            "running-a-job-by-hand"
          ),
        ],
        key: "commands",
      },
      {
        items: [
          source("deploy", "infra/deploy/README.md"),
          source("server", "server/cmd/publira/README.md"),
          source("storefront", "apps/web-storefront/README.md"),
          source("admin", "apps/web-admin/README.md"),
          source("platform", "apps/web-platform/README.md"),
          source("emailRenderer", "apps/email-renderer/README.md"),
          source("imageServer", "image-server/README.md"),
          guide("processes", "deployments/overview", "what-an-install-runs"),
          guide("composeEnv", "deployments/docker-compose", "write-env"),
        ],
        key: "configuration",
      },
    ],
    key: "operating",
  },
  {
    groups: [
      {
        items: [
          guide("apiKeys", integrationPage, "api-keys"),
          guide("apiRequests", integrationPage, "making-a-request"),
          source("adminApi", "proto/publira/admin/v1"),
          source("publicApi", "proto/publira/v1"),
          source("sharedTypes", "proto/publira/types/v1"),
          guide(
            "publicApiPromise",
            "deployments/releases",
            "installed-apps-and-the-public-api"
          ),
          source("contractRules", "proto/README.md"),
        ],
        key: "api",
      },
      {
        items: [
          guide("webhookEndpoints", integrationPage, "webhook-endpoints"),
          guide("webhookEvents", integrationPage, "events"),
          guide("webhookBody", integrationPage, "the-body"),
          guide("webhookVerifying", integrationPage, "verifying-a-delivery"),
          guide("webhookRetries", integrationPage, "retries-and-resending"),
        ],
        key: "webhooks",
      },
    ],
    key: "integrating",
  },
  {
    groups: [
      {
        items: [
          source("platformApi", "proto/publira/platform/v1"),
          source("emailApi", "proto/publira/email/v1"),
          source("imageApi", "proto/publira/image/v1"),
        ],
        key: "services",
      },
    ],
    key: "internal",
  },
] as const satisfies readonly ReferenceSection[];

type ReferenceSections = typeof referenceSections;

export type ReferenceSectionKey = ReferenceSections[number]["key"];

export type ReferenceGroupKey =
  ReferenceSections[number]["groups"][number]["key"];

export type ReferenceItemKey =
  ReferenceSections[number]["groups"][number]["items"][number]["key"];

/** Every path of the repository the index names, which the snapshot looks up. */
export const referenceSourcePaths: readonly string[] =
  referenceSections.flatMap(({ groups }) =>
    groups.flatMap(({ items }) =>
      items.flatMap((item) => (item.source ? [item.source] : []))
    )
  );

/** The URL segment of the index below a version, beside the version's pages. */
export const docsReferenceSlug = "reference";

/**
 * A file or a directory of the repository as GitHub shows it at `ref`: the
 * tag a release was read from, or the branch `next` is.
 */
export const getSourceUrl = (
  ref: string,
  type: "blob" | "tree",
  path: string
) => `https://github.com/${docsRepository}/${type}/${ref}/${path}`;
