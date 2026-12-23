import { deploy } from "#lib/deploy-hook";
import { docsBranch } from "#lib/docs-path";
import { fetchGitHub } from "#lib/github";

interface GitTree {
  readonly tree: readonly {
    readonly path: string;
    readonly sha: string;
    readonly type: string;
  }[];
}

/** The Git tree of `docs/` at the head of publira/publira's `main`. */
const fetchDocsTree = async () => {
  const response = await fetchGitHub(`git/trees/${docsBranch}`);

  if (!response.ok) {
    throw new Error(
      `GitHub responded to the ${docsBranch} tree with ${response.status}`
    );
  }

  // SAFETY: the shape GitHub documents for "Get a tree".
  const { tree } = (await response.json()) as GitTree;

  const docs = tree.find(
    ({ path, type }) => path === "docs" && type === "tree"
  );

  if (!docs) {
    throw new Error(`${docsBranch} has no docs/ directory`);
  }

  return docs.sha;
};

/**
 * Starts a deployment when `docs/` on `main` differs from `deployedTree`, and
 * tells whether it did. Nothing records the request, so the next check retries
 * one whose deployment failed.
 */
export const deployChangedDocs = async (deployedTree: string) => {
  const changed = (await fetchDocsTree()) !== deployedTree;

  if (changed) {
    await deploy();
  }

  return changed;
};
