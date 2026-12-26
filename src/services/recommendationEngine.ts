import { ALL_COURSES } from '../data/courses';
import type {
  AssessmentAttempt,
  CourseDefinition,
  CourseProgress,
  DiagnosticAttempt,
  LearnerProfile,
  SkillProgress,
} from '../types/skillverse';

export interface RecommendedCourse {
  course: CourseDefinition;
  score: number;
  reasons: string[];
  prerequisiteStatus: 'ready' | 'needs-prereq' | 'skipped-via-diagnostic';
  missingPrerequisites: string[];
  estimatedDays: number;
}

export function recommendCoursesForLearner(params: {
  profile: LearnerProfile;
  courses?: CourseDefinition[];
  progress?: Record<string, SkillProgress>;
  courseProgress?: Record<string, CourseProgress>;
  assessments?: AssessmentAttempt[];
  diagnostics?: DiagnosticAttempt[];
  limit?: number;
}): RecommendedCourse[] {
  const {
    profile,
    courses = ALL_COURSES,
    progress = {},
    courseProgress = {},
    assessments = [],
    diagnostics = [],
    limit = 6,
  } = params;

  const disciplineTokens = profile.discipline
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);

  const interestTokens = [
    ...profile.targetSkills,
    ...profile.interests,
    ...(profile.softwareExperience || []),
    ...(profile.educationBackground ? [profile.educationBackground] : []),
  ]
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

  const knownTokens = profile.knownSkills
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

  const completedIds = new Set<string>([
    ...Object.entries(progress)
      .filter(([, p]) => p.completed)
      .map(([id]) => id),
    ...Object.entries(courseProgress)
      .filter(([, cp]) => cp.completedStageIds.length >= 10)
      .map(([id]) => id),
  ]);

  const passedDiagIds = new Set<string>(
    diagnostics.filter((d) => d.passed).map((d) => d.courseId)
  );

  // Detect weak areas from past assessments (< 70%)
  const weakSkillIds = new Set<string>(
    assessments.filter((a) => a.score < 70).map((a) => a.skillId)
  );

  const objectives = new Set(profile.objectives || []);
  const prefs = new Set(profile.learningPreferences || []);
  const dailyHours = Math.max(0.25, (profile.dailyMinutes || 30) / 60);

  const ranked = courses
    .filter((c) => !completedIds.has(c.id))
    .map((course): RecommendedCourse => {
      let score = 0;
      const reasons: string[] = [];
      const hay = `${course.title} ${course.category} ${course.subField} ${course.summary} ${course.tags.join(' ')} ${course.applications.join(' ')}`.toLowerCase();

      // 1. Direct target skills & interests
      const matchedInterests = interestTokens.filter((t) => hay.includes(t));
      if (matchedInterests.length > 0) {
        score += Math.min(8, matchedInterests.length * 3.5);
        reasons.push(`Matches your goal/interest in "${matchedInterests[0]}"`);
      }

      // 2. Learner objectives
      if (
        (objectives.has('freelancing') || profile.role === 'Creator / Freelancer') &&
        (course.category === 'Freelancing & Income' ||
          (course.freelanceUseCases && course.freelanceUseCases.length > 0))
      ) {
        score += 5;
        reasons.push('Aligned with your freelancing / income objective');
      }
      if (objectives.has('creative') && course.category === 'Visual & Creative') {
        score += 5;
        reasons.push('Supports your creative & artistic goal');
      }
      if (
        objectives.has('entrepreneurship') &&
        (course.category === 'Content Creation' ||
          course.id === 'ai-product-dev' ||
          course.category === 'Freelancing & Income')
      ) {
        score += 4;
        reasons.push('Practical for building projects or ventures');
      }
      if (
        objectives.has('research') &&
        (course.world === 'engineering' || course.world === 'interdisciplinary')
      ) {
        score += 3;
        reasons.push('Builds experimental and analytical depth for research');
      }
      if (objectives.has('career') && course.professionalApplications.length > 0) {
        score += 2;
      }

      // 3. Discipline alignment
      const discHit = disciplineTokens.find((t) => hay.includes(t));
      if (discHit) {
        score += 3;
        reasons.push(`Connects to your ${profile.discipline} background`);
      }

      // 4. Equipment / Lab access fit
      if (profile.labAccess === 'No Physical Lab Access' && course.simulationId) {
        score += 4;
        reasons.push('Includes interactive browser studio (no physical equipment needed)');
      }

      // 5. Budget / free alternative fit
      if (profile.budgetPreference === 'free-only' && course.freeAlternatives.length > 0) {
        score += 1.5;
        if (!reasons.length) reasons.push(`Can be practised free with ${course.freeAlternatives[0]}`);
      }

      // 6. Learning preferences
      if (prefs.has('simulations') && course.simulationId) {
        score += 2.5;
      }
      if (prefs.has('projects') && course.createBrief.checklist.length >= 3) {
        score += 1.5;
      }

      // 7. Diagnostic & assessment feedback
      if (weakSkillIds.has(course.id)) {
        score += 4;
        reasons.unshift('Recommended review based on a recent assessment score below 70%');
      }
      const failedDiag = diagnostics.find((d) => d.courseId === course.id && !d.passed);
      if (failedDiag) {
        score += 3.5;
        reasons.unshift('Suggested to strengthen diagnostic gaps before advancing');
      }

      // 8. Difficulty fit
      if (course.difficulty === profile.level) {
        score += 2;
      } else if (profile.level === 'Beginner' && course.difficulty === 'Advanced') {
        score -= 3;
      }

      // 9. Avoid recommending courses already largely covered by knownSkills unless explicitly targeted
      const knownMatch = knownTokens.filter((t) => course.title.toLowerCase().includes(t));
      if (knownMatch.length >= 2 && matchedInterests.length === 0) {
        score -= 2.5;
      }

      // 10. Prerequisite status check
      const prereqIds = course.prerequisiteCourseIds || [];
      const missingPrereqs: string[] = [];
      let skippedViaDiagnostic = false;

      if (passedDiagIds.has(course.id)) {
        skippedViaDiagnostic = true;
      } else {
        for (const pid of prereqIds) {
          if (completedIds.has(pid) || passedDiagIds.has(pid)) continue;
          const prereqCourse = courses.find((c) => c.id === pid);
          if (prereqCourse) {
            missingPrereqs.push(prereqCourse.title);
          }
        }
      }

      const prerequisiteStatus: RecommendedCourse['prerequisiteStatus'] = skippedViaDiagnostic
        ? 'skipped-via-diagnostic'
        : missingPrereqs.length > 0
          ? 'needs-prereq'
          : 'ready';

      if (prerequisiteStatus === 'needs-prereq') {
        score -= 1.5;
      }

      return {
        course,
        score: Number(score.toFixed(2)),
        reasons:
          reasons.length > 0
            ? reasons.slice(0, 2)
            : [`Well suited for ${profile.level.toLowerCase()} learners (${course.category})`],
        prerequisiteStatus,
        missingPrerequisites: missingPrereqs,
        estimatedDays: Math.max(1, Math.ceil(course.durationHours / dailyHours)),
      };
    });

  return ranked
    .sort((a, b) => b.score - a.score || a.course.durationHours - b.course.durationHours)
    .slice(0, limit);
}
