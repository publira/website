// The repositories the project publishes, and the website's own, which a
// reader is sent to when they report a problem or contribute a change.

const organizationUrl = "https://github.com/publira";

const names = [
  "publira",
  "comic-viewer",
  "epub",
  "messageformat-dart",
  "intl",
  "next-cache-handlers",
  "design-tokens",
  "epub-web",
] as const;

export type RepositoryName = (typeof names)[number] | "website";

export interface Repository {
  readonly href: string;
  /** `publira/<repository>`, as GitHub writes it. */
  readonly name: string;
}

const toRepository = (name: RepositoryName): Repository => ({
  href: `${organizationUrl}/${name}`,
  name: `publira/${name}`,
});

/** The platform, then the libraries and the application built on them. */
export const repositories: readonly Repository[] = names.map(toRepository);

/** The platform's repository, where its code and its documentation live. */
export const platformRepository = toRepository("publira");

/** This site's repository. */
export const websiteRepository = toRepository("website");

/** A repository of the organization, by its name there. */
export const getRepository = toRepository;

/** The organization's security policy, which a repository without its own follows. */
export const organizationSecurityPolicyUrl = `${organizationUrl}/.github/blob/main/SECURITY.md`;
