/** Learn's addresses: the library and a course for HR, and your own courses. */
export const LEARN = "/dashboard/learning";
export const COMPLETION_REPORT = "/dashboard/reports/learning/completion";

const at = (slug: string) => `${LEARN}/${encodeURIComponent(slug)}`;

export const courseHref = at;
export const rulesHref = (slug: string) => `${at(slug)}/rules`;
export const peopleHref = (slug: string) => `${at(slug)}/people`;

export const MY_COURSES = "/ess/learning";
export const TRAINING_LOG = `${MY_COURSES}/log`;

export const myCourseHref = (slug: string) => `${MY_COURSES}/${slug}`;
export const myLessonHref = (slug: string, code: string) => `${MY_COURSES}/${slug}/${code}`;
