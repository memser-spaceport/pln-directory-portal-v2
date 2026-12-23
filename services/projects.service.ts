import { expireProjectDetail } from '@/app/actions/projects.actions';
import { getHeader } from '@/utils/common.utils';
import { DEFAULT_PROJECT_TAGS } from '@/utils/constants';

export const getProject = async (id: string, options: any) => {
  const requestOPtions: RequestInit = {
    method: 'GET',
    headers: getHeader(''),
    cache: 'force-cache',
    next: { tags: ['project-detail'] },
  };
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/projects/${id}?${new URLSearchParams(options)}`,
    requestOPtions,
  );
  if (!response?.ok) {
    // The status lets the profile page answer a real 404 for an unknown project (LAB-2922).
    return { error: { status: response?.status, statusText: response?.statusText } };
  }

  const result = await response?.json();
  const formattedData = getFormattedProject(result);
  return { data: { formattedData } };
};

export const deleteProject = async (uid: string, authToken: string) => {
  const requestOptions = { method: 'DELETE', headers: getHeader(authToken) };
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/projects/${uid}`, requestOptions);
  if (!response?.ok) {
    return { error: { statusText: response?.statusText } };
  }
  const result = await response.json();

  return { data: result, ok: response?.ok, status: response?.status };
};

/** Every project save goes through here, so none leaves the cached project behind (LAB-3772). */
const putProject = async (uid: string, body: any, authToken: string) => {
  const requestOptions: RequestInit = {
    method: 'PUT',
    headers: getHeader(authToken),
    cache: 'no-store',
    body: JSON.stringify(body),
  };
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/projects/${uid}`, requestOptions);
  if (!response?.ok) {
    return { error: { statusText: response?.statusText } };
  }
  const result = await response.json();

  try {
    await expireProjectDetail();
  } catch (error) {
    // The project is saved: a cache that could not be cleared must not read as a failed save.
    console.error(error);
  }

  return { data: result, ok: response?.ok, status: response?.status };
};

export const updateProject = async (uid: string, payload: any, authToken: string) =>
  putProject(uid, formatToSave(payload), authToken);

/**
 * Saves one text of a project and keeps every other field as it is in the API now, not as the page loaded it
 * (LAB-3772). The API has no partial save (a body with no `contributingTeams` removes them), so the body is the latest
 * project with that one field changed.
 */
export const updateProjectText = async (
  uid: string,
  change: { description: string } | { readMe: string },
  authToken: string,
) => {
  // `t` gets past the API's own response cache, which is keyed by URL: an old copy here would undo someone's save.
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/projects/${uid}?t=${Date.now()}`, {
    method: 'GET',
    headers: getHeader(''),
    cache: 'no-store',
  });
  if (!response?.ok) {
    return { error: { statusText: response?.statusText } };
  }
  const latest = await response.json();

  // The API refuses null in some of these fields and leaves a missing one as it is, so null is left out.
  const body = {
    name: latest.name,
    tagline: latest.tagline,
    description: latest.description,
    lookingForFunding: latest.lookingForFunding,
    readMe: latest.readMe ?? undefined,
    maintainingTeamUid: latest.maintainingTeamUid,
    tags: latest.tags ?? undefined,
    contactEmail: latest.contactEmail ?? undefined,
    kpis: latest.kpis ?? undefined,
    logoUid: latest.logoUid ?? undefined,
    projectLinks: latest.projectLinks ?? undefined,
    contributingTeams: (latest.contributingTeams ?? []).map((team: any) => ({ uid: team.uid, name: team.name })),
    contributions: (latest.contributions ?? []).map((contribution: any) => ({
      memberUid: contribution.member?.uid,
      uid: contribution.uid,
    })),
    focusAreas: latest.projectFocusAreas ?? [],
    ...change,
  };
  return putProject(uid, body, authToken);
};

const getFormattedProject = (project: any) => {
  try {
    const formattedProject: any = {};
    if (project) {
      formattedProject['id'] = project.uid ?? '';
      formattedProject['name'] = project.name ?? '';
      formattedProject['tagline'] = project.tagline ?? '';
      formattedProject['description'] = project.description ?? '';
      formattedProject['contactEmail'] = project.contactEmail ?? '';
      formattedProject['logo'] = project.logo?.url ?? null;
      formattedProject['logoUid'] = project?.logo?.uid ?? null;
      formattedProject['fundingNeeded'] = project.lookingForFunding ?? false;
      formattedProject['kpis'] = project.kpis ?? [];
      formattedProject['readMe'] = project.readMe ?? '';
      formattedProject['teamUid'] = project.maintainingTeamUid;
      formattedProject['maintainingTeam'] = project.maintainingTeam;
      formattedProject['isDeleted'] = project.isDeleted ?? false;
      formattedProject['lookingForFunding'] = project.lookingForFunding ?? false;
      formattedProject['createdBy'] = project.createdBy ?? null;
      formattedProject['score'] = project.score ?? null;
      formattedProject['projectFocusAreas'] = project.projectFocusAreas ?? [];
      formattedProject['osoProjectName'] = project.osoProjectName ?? null;
      formattedProject['tags'] = project.tags ?? [];

      const tempContributors: any = [];
      project?.contributions?.map((mem: any) => {
        const memberObj: any = {};
        memberObj['logo'] = mem?.member?.image ? mem?.member?.image?.url : null;
        const mainTeam = mem?.member?.teamMemberRoles?.filter((teamRoles: any) => {
          return teamRoles?.mainTeam === true;
        });
        memberObj['mainTeam'] = mainTeam && mainTeam?.length > 0 ? mainTeam[0] : null;
        memberObj['name'] = mem?.member?.name;
        const teamLead = mem?.member?.teamMemberRoles?.some((team: any) => team.teamLead);
        (memberObj['teamLead'] = teamLead), (memberObj['teamMemberRoles'] = mem?.member?.teamMemberRoles);
        (memberObj['uid'] = mem?.member?.uid), (memberObj['cuid'] = mem?.uid);
        tempContributors.push(memberObj);
      });
      formattedProject['contributors'] = tempContributors;

      const tempCTeams: any = [];
      project.contributingTeams?.map((team: any) => {
        const teamObj: any = {};
        teamObj['uid'] = team?.uid;
        teamObj['name'] = team?.name;
        teamObj['logo'] = team?.logo ? team?.logo?.url : null;
        tempCTeams.push(teamObj);
      });
      formattedProject['contributingTeams'] = tempCTeams;

      const tempProjectlinks: any = [];
      project.projectLinks?.map((link: any, index: any) => {
        const urlObj: any = {};
        urlObj['name'] = link?.name;
        urlObj['url'] = link?.url;
        urlObj['id'] = index;
        tempProjectlinks.push(urlObj);
      });
      formattedProject['projectLinks'] = tempProjectlinks;

      const tempKpi: any = [];
      project.kpis?.forEach((kpi: any, index: any) => {
        const kpiObj: any = {};
        kpiObj['name'] = kpi?.key;
        kpiObj['value'] = kpi?.value;
        kpiObj['id'] = index;
        tempKpi.push(kpiObj);
      });
      formattedProject['KPIs'] = tempKpi;
    }
    return formattedProject;
  } catch (err) {
    console.error(err);
    return null;
  }
};

export const addProject = async (data: any, authToken: string | undefined) => {
  const requestOptions: RequestInit = {
    method: 'POST',
    cache: 'no-store',
    headers: getHeader(authToken),

    body: JSON.stringify(formatToSave(data)),
  };
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/projects`, requestOptions);
  if (!response.ok) {
    return { error: { status: response.status } };
  }
  return await response.json();
};

export const getTagsLabel = (tags: string[]) => {
  const projectTags = tags.map((t: string) => t.toLowerCase()) ?? [];
  const tagsObjList = DEFAULT_PROJECT_TAGS.filter((tag) => {
    return projectTags.includes(tag.label.toLowerCase());
  });
  return tagsObjList;
};

export const getRemainingTags = (tags: any, tagsCountToShow: any) => {
  return tags
    .slice(tagsCountToShow)
    .map((item: any) => item.label)
    .join(',');
};

export const getProjectFilters = async (options: any) => {
  try {
    const requestOPtions: RequestInit = { method: 'GET', headers: getHeader('') };
    const response = await fetch(
      `${process.env.DIRECTORY_API_URL}/v1/projects/filters?${new URLSearchParams(options)}`,
      requestOPtions,
    );
    if (!response?.ok) {
      return { error: { statusText: response?.statusText } };
    }

    const result = await response?.json();
    return { data: result };
  } catch (err) {
    return { error: err };
  }
};

const formatToSave = (payload: any) => {
  const objectToSave: any = {
    name: payload?.name?.trim(),
    tagline: payload?.tagline?.trim(),
    description: payload?.description?.trim(),
    lookingForFunding: payload?.lookingForFunding,
    readMe: payload?.readMe,
    maintainingTeamUid: payload?.maintainingTeamUid,
    tags: payload?.tags,
  };

  if (payload?.contactEmail) {
    objectToSave['contactEmail'] = payload.contactEmail.trim();
  } else {
    objectToSave['contactEmail'] = null;
  }
  objectToSave['kpis'] = payload?.kpis;
  objectToSave['logoUid'] = payload?.logoUid;

  objectToSave['projectLinks'] = payload.projectLinks;

  objectToSave['contributingTeams'] = payload?.contributingTeams;
  objectToSave['contributions'] = payload?.contributions;
  objectToSave['focusAreas'] = payload?.projectFocusAreas ?? [];
  return objectToSave;
};

