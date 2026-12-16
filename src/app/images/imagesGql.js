import { gql } from '@apollo/client';

// ---------------------------------------------------------------------------
// GraphQL
// ---------------------------------------------------------------------------

export const GOLDEN_IMAGE_FIELDS = gql`
  fragment GoldenImageFields on GoldenImage {
    id
    name
    osType
    osVersion
    baseDiskPath
    sizeBytes
    status
    version
    parentImageId
    sourceType
    sourceMachineId
    sourceTemplateId
    hardeningApplied
    notes
    createdById
    createdAt
    updatedAt
    sealedAt
    deprecatedAt
  }
`;

export const GOLDEN_IMAGES_QUERY = gql`
  query GoldenImages {
    goldenImages {
      ...GoldenImageFields
    }
  }
  ${GOLDEN_IMAGE_FIELDS}
`;

export const CREATE_FROM_TEMPLATE = gql`
  mutation CreateGoldenImageFromTemplate($input: CreateGoldenImageFromTemplateInput!) {
    createGoldenImageFromTemplate(input: $input) {
      success
      error
      image { ...GoldenImageFields }
    }
  }
  ${GOLDEN_IMAGE_FIELDS}
`;

export const CAPTURE_FROM_MACHINE = gql`
  mutation CaptureGoldenImageFromMachine($input: CaptureGoldenImageFromMachineInput!) {
    captureGoldenImageFromMachine(input: $input) {
      success
      error
      image { ...GoldenImageFields }
    }
  }
  ${GOLDEN_IMAGE_FIELDS}
`;

export const PUBLISH = gql`
  mutation PublishGoldenImage($id: ID!) {
    publishGoldenImage(id: $id) { success error image { id status updatedAt } }
  }
`;

export const DEPRECATE = gql`
  mutation DeprecateGoldenImage($id: ID!) {
    deprecateGoldenImage(id: $id) { success error image { id status deprecatedAt } }
  }
`;

export const DELETE = gql`
  mutation DeleteGoldenImage($id: ID!) {
    deleteGoldenImage(id: $id)
  }
`;

export const RETRY_BUILD = gql`
  mutation RetryBuildGoldenImage($id: ID!) {
    retryBuildGoldenImage(id: $id) { success error image { id status updatedAt } }
  }
`;

// ---------------------------------------------------------------------------
// Pure helpers & presentation metadata
// ---------------------------------------------------------------------------

export const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// `GoldenImageStatus` / `GoldenImageOsType` are type-graphql enums, so the API
// serialises them as UPPERCASE keys ('FAILED', 'FEDORA', 'WINDOWS_11') even
// though the DB stores lowercase values. Everything below compares against
// lowercase, so normalise status at the data boundary once, up front.
export const normStatus = (s) => String(s ?? '').toLowerCase();

export const OS_LABELS = {
  'windows-11': 'Windows 11',
  windows_11: 'Windows 11',
  'windows-10': 'Windows 10',
  windows_10: 'Windows 10',
  ubuntu: 'Ubuntu',
  fedora: 'Fedora',
};

export function osLabel(osType) {
  if (!osType) return 'Unknown OS';
  const k = String(osType).toLowerCase();
  return OS_LABELS[k] || titleCase(k.replace(/[-_]/g, ' '));
}

// Badge tone per lifecycle status. `Badge` tones are the SEMANTIC set
// (success/warning/danger/info/purple/neutral) — not the Progress color set.
export const STATUS_TONE = {
  building: 'info',
  draft: 'warning',
  published: 'success',
  deprecated: 'neutral',
  failed: 'danger',
};

export const STEP_LABELS = {
  queued: 'Queued',
  creating_temp_vm: 'Creating temp VM',
  spawning_vm: 'Spawning VM',
  waiting_for_agent: 'Waiting for agent',
  sealing: 'Sealing image',
  waiting_for_shutdown: 'Waiting for shutdown',
  promoting_disk: 'Promoting disk',
  stopping_source: 'Stopping source',
  cloning_disk: 'Cloning disk',
  starting_for_seal: 'Starting for seal',
  preparing: 'Preparing',
};

// Filterable lifecycle states, in the order the header filter presents them.
// `all` is always shown; the rest only appear when at least one image is in
// that state, so the control never advertises an empty bucket.
export const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'building', label: 'Building' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'failed', label: 'Failed' },
  { value: 'deprecated', label: 'Deprecated' },
];

// A single at-a-glance chip summarising where the whole family stands. Building
// wins (something is happening now), then a published head, then failure, then
// deprecated/draft — the same precedence an operator scans for.
export function familyChip(versions) {
  if (versions.some((v) => v.status === 'building')) {
    return { tone: 'info', label: 'Building', pulse: true };
  }
  const published = versions.filter((v) => v.status === 'published');
  if (published.length) {
    const head = published.reduce((a, b) => (a.version > b.version ? a : b));
    return { tone: 'success', label: `v${head.version} published` };
  }
  if (versions.some((v) => v.status === 'failed')) {
    return { tone: 'danger', label: 'Build failed' };
  }
  if (versions.length && versions.every((v) => v.status === 'deprecated')) {
    return { tone: 'neutral', label: 'Deprecated' };
  }
  return { tone: 'warning', label: 'Draft' };
}

/**
 * Group images into families. A family is the root (no parentImageId) plus
 * every descendant reachable via parentImageId. Ungrouped images appear as
 * single-member families.
 */
export function groupIntoFamilies(images) {
  const byId = new Map(images.map((img) => [img.id, img]));
  const roots = images.filter((img) => !img.parentImageId || !byId.has(img.parentImageId));
  const descendants = (rootId) => {
    const out = [];
    const queue = images.filter((img) => img.parentImageId === rootId);
    while (queue.length) {
      const next = queue.shift();
      out.push(next);
      for (const child of images) {
        if (child.parentImageId === next.id) queue.push(child);
      }
    }
    return out;
  };
  return roots.map((root) => ({
    root,
    versions: [root, ...descendants(root.id)].sort(
      (a, b) => a.version - b.version
    ),
  }));
}
