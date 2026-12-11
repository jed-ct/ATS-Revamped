export interface RefOption {
  id: number;
  name: string;
}

export interface UpbDegreeOption {
  degreeId: number;
  degreeTypeId: number | null;
  collegeId: number;
  degreeName: string;
}

export interface UpbSpecializationsResponse {
  majors: RefOption[];
  minors: RefOption[];
}

export interface SurveyOptions {
  sexOptions: RefOption[];
  genderOptions: RefOption[];
  titleOptions: RefOption[];
  upbColleges: RefOption[];
  degreeTypes: RefOption[];
  academicPaths: RefOption[];
  employmentStatuses: RefOption[];
  chapters: RefOption[];
}

export interface SurveyAddressInput {
  country: string;
  region: string;
  province: string;
  city: string;
  barangay: string;
  streetAddress: string;
}

export interface AdvancedEducationEntry {
  degreeTypeId: string;
  university: string;
  degree: string;
  yearStarted: string;
  yearGraduated: string;
  currentlyTaking: boolean;
}

export interface SurveySubmissionPayload {
  familyName: string;
  givenName: string;
  middleName: string;
  maidenName: string;
  sexAtBirth: string;
  gender: string;
  presentAddress: SurveyAddressInput;
  permanentAddress: SurveyAddressInput;
  countryCode: string;
  mobileNumber: string;
  emailAddress: string;
  socialMediaLink: string;
  studentId: string;
  titleId: string;
  upbCollegeId: string;
  upbDegreeId: string;
  upbMajorId: string;
  upbMinorId: string;
  upbYearStarted: string;
  upbYearGraduated: string;
  upbHonor: string;
  advancedEducations: AdvancedEducationEntry[];
  academicPathId: string;
  shifteePreviousCollegeId: string;
  shifteePreviousDegreeId: string;
  shifteePreviousMajorId: string;
  shifteePreviousMinorId: string;
  transfereePreviousUniversity: string;
  transfereePreviousCollege: string;
  transfereePreviousDegree: string;
  employmentStatusIds: string[];
  company: string;
  position: string;
  employmentYearStarted: string;
  employmentAddress: SurveyAddressInput;
  employmentMobileNumber: string;
  employmentEmailAddress: string;
  employmentBusinessWebsite: string;
  isAlumniAssocMember: "Yes" | "No" | "";
  chapterId: string;
  alumniAssocHighestPosition: string;
  alumniAssocYearStarted: string;
  alumniAssocYearEnded: string;
}
