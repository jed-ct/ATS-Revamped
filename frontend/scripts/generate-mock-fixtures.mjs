#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, "..");
const sqlPath = path.resolve(frontendRoot, "../backend/db/01-init.sql");
const fixturesDir = path.resolve(frontendRoot, "src/lib/api/mock/fixtures");

fs.mkdirSync(fixturesDir, { recursive: true });

const sql = fs.readFileSync(sqlPath, "utf8");

function parseCopyBlock(tableName) {
  const regex = new RegExp(
    `COPY public\\.${tableName} \\(([^)]+)\\) FROM stdin;\\r?\\n([\\s\\S]*?)\\r?\\n\\\\\\.`,
    "m"
  );
  const match = sql.match(regex);
  if (!match) return [];
  const columns = match[1].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
  const body = match[2];
  if (!body || !body.trim()) return [];

  const rows = [];
  for (const line of body.split(/\r?\n/)) {
    if (!line) continue;
    const parts = line.split("\t");
    const obj = {};
    columns.forEach((col, idx) => {
      const raw = parts[idx];
      if (raw === undefined || raw === "\\N") {
        obj[col] = null;
      } else {
        obj[col] = raw.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\\\/g, "\\");
      }
    });
    rows.push(obj);
  }
  return rows;
}

const toInt = (v) => (v === null || v === undefined || v === "" ? null : Number.parseInt(v, 10));
const toBool = (v) => v === "t" || v === "true" || v === true;

const reference = {
  acadColleges: parseCopyBlock("acad_colleges").map((r) => ({
    collegeId: toInt(r.college_id),
    isUpb: toBool(r.is_upb),
    collegeName: r.college_name,
  })),
  acadDegrees: parseCopyBlock("acad_degrees").map((r) => ({
    degreeId: toInt(r.degree_id),
    degreeTypeId: toInt(r.degree_type_id),
    collegeId: toInt(r.college_id),
    isUpb: toBool(r.is_upb),
    degreeName: r.degree_name,
  })),
  acadMajors: parseCopyBlock("acad_majors").map((r) => ({
    majorId: toInt(r.major_id),
    degreeId: toInt(r.degree_id),
    isUpb: toBool(r.is_upb),
    majorName: r.major_name,
  })),
  acadMinors: parseCopyBlock("acad_minors").map((r) => ({
    minorId: toInt(r.minor_id),
    degreeId: toInt(r.degree_id),
    isUpb: toBool(r.is_upb),
    minorName: r.minor_name,
  })),
  acadUniversities: parseCopyBlock("acad_universities").map((r) => ({
    universityId: toInt(r.university_id),
    universityName: r.university_name,
  })),
  refAcademicPaths: parseCopyBlock("ref_academic_paths").map((r) => ({
    pathId: toInt(r.path_id),
    pathName: r.path_name,
  })),
  refChapters: parseCopyBlock("ref_chapters").map((r) => ({
    chapterId: toInt(r.chapter_id),
    chapterName: r.chapter_name,
  })),
  refDegreeTypes: parseCopyBlock("ref_degree_type").map((r) => ({
    degreeTypeId: toInt(r.degree_type_id),
    degreeTypeName: r.degree_type_name,
  })),
  refEmploymentStatuses: parseCopyBlock("ref_employment_status").map((r) => ({
    statusId: toInt(r.status_id),
    statusName: r.status_name,
  })),
  refGenders: parseCopyBlock("ref_gender").map((r) => ({
    genderId: toInt(r.gender_id),
    genderName: r.gender_name,
  })),
  refSexes: parseCopyBlock("ref_sex").map((r) => ({
    sexId: toInt(r.sex_id),
    sexName: r.sex_name,
  })),
  refTitles: parseCopyBlock("ref_titles").map((r) => ({
    titleId: toInt(r.title_id),
    titleName: r.title_name,
  })),
};

const alumni = parseCopyBlock("alumni").map((r) => ({
  alumnusId: toInt(r.alumnus_id),
  studentId: r.student_id,
  familyName: r.family_name,
  givenName: r.given_name,
  middleName: r.middle_name,
  maidenName: r.maiden_name,
  sexId: toInt(r.sex_id),
  genderId: toInt(r.gender_id),
  titleId: toInt(r.title_id),
  academicPathId: toInt(r.academic_path_id),
  countryCode: r.country_code,
  mobileNumber: r.mobile_number,
  emailAddress: r.email_address,
  socialMediaLink: r.social_media_link,
  createdAt: r.created_at,
}));

const addresses = parseCopyBlock("addresses").map((r) => ({
  addressId: toInt(r.address_id),
  country: r.country,
  region: r.region,
  province: r.province,
  city: r.city,
  barangay: r.barangay,
  streetAddress: r.street_address,
}));

const alumniAddresses = parseCopyBlock("alumni_addresses").map((r) => ({
  alumnusId: toInt(r.alumnus_id),
  addressId: toInt(r.address_id),
  addressType: r.address_type,
}));

const educationalAttainments = parseCopyBlock("educational_attainments").map((r) => ({
  educationId: toInt(r.education_id),
  alumnusId: toInt(r.alumnus_id),
  educationType: r.education_type,
  universityId: toInt(r.university_id),
  collegeId: toInt(r.college_id),
  degreeId: toInt(r.degree_id),
  majorId: toInt(r.major_id),
  minorId: toInt(r.minor_id),
  yearStarted: toInt(r.year_started),
  yearGraduated: toInt(r.year_graduated),
  honorDistinction: r.honor_distinction,
}));

const employments = parseCopyBlock("employments").map((r) => ({
  employmentId: toInt(r.employment_id),
  alumnusId: toInt(r.alumnus_id),
  companyName: r.company_name,
  position: r.position,
  yearStarted: toInt(r.year_started),
  addressId: toInt(r.address_id),
  companyEmail: r.company_email,
  companyMobile: r.company_mobile,
  businessWebsite: r.business_website,
}));

const alumniEmploymentStatuses = parseCopyBlock("alumni_employment_statuses").map((r) => ({
  alumnusId: toInt(r.alumnus_id),
  statusId: toInt(r.status_id),
}));

const alumniMemberships = parseCopyBlock("alumni_memberships").map((r) => ({
  membershipId: toInt(r.membership_id),
  alumnusId: toInt(r.alumnus_id),
  chapterId: toInt(r.chapter_id),
  highestPosition: r.highest_position,
  yearStarted: toInt(r.year_started),
  yearEnded: toInt(r.year_ended),
}));

// Seed realistic News, Featured Alumni, and Albums using the real copied image assets in public/assets/
const content = {
  news: [
    {
      id: 1,
      title: "UP Baguio Alumni Homecoming 2026: Rekindling Honor and Excellence in the Pines",
      contentSummary:
        "Hundreds of UP Baguio graduates from across the Philippines and overseas gathered at the campus for the annual Grand Alumni Homecoming, featuring leadership forums and recognition rites.",
      content:
        "The University of the Philippines Baguio Alumni Relations Office welcomed more than four hundred graduates spanning five decades for the 2026 Grand Alumni Homecoming.\n\nHighlights included the Morning Oblation Walk, a keynote forum on Cordillera sustainable development led by distinguished alumni fellows, and the launching of the UPB Alumni Tracer Portal to keep Iskolar ng Bayan connected across chapters worldwide.\n\nProceeds from the evening fellowship dinner will directly support student scholarship grants and undergraduate research stipends for the upcoming academic year.",
      imageUrl: "/assets/aro_oblation.jpg",
      image2: "/assets/aro_inanglaya.jpg",
      image3: "/assets/aro_upb.jpg",
      createdAt: "2026-05-13T09:00:00Z",
    },
    {
      id: 2,
      title: "ARO Launches Enhanced Digital Alumni Tracer and Career Analytics Initiative",
      contentSummary:
        "The new Alumni Tracer System empowers institutional planning with real-time geographic, degree, and employment analytics across UP Baguio colleges.",
      content:
        "To better understand graduate outcomes and strengthen curriculum alignment, the Alumni Relations Office has rolled out an upgraded digital Alumni Tracer System.\n\nAlumni can now complete the four-step tracer survey in minutes, updating their present address, postgraduate achievements, employment history, and chapter involvement.\n\nAggregated trends are showcased publicly on the Analytics Dashboard while maintaining strict privacy safeguards for individual alumni records.",
      imageUrl: "/assets/aro_inanglaya.jpg",
      image2: "/assets/aro_upb.jpg",
      image3: "",
      createdAt: "2026-05-11T14:30:00Z",
    },
    {
      id: 3,
      title: "Cordillera Heritage & Arts Exhibition Showcases Works by UPB Fine Arts Alumni",
      contentSummary:
        "Museo Kordilyera hosts a month-long retrospective celebrating contemporary visual narratives by UP Baguio BFA graduates.",
      content:
        "Opening this month at Museo Kordilyera, the Cordillera Heritage & Arts Exhibition brings together thirty-two paintings, textiles, and mixed-media installations crafted by UP Baguio College of Arts and Communication alumni.\n\nCurators emphasized the enduring dialogue between highland traditions and contemporary Filipino visual discourse. Guided tours and artist talks are open to students, alumni, and the Baguio community every Saturday afternoon.",
      imageUrl: "/assets/aro_upb.jpg",
      image2: "/assets/aro_oblation.jpg",
      image3: "",
      createdAt: "2026-05-09T10:15:00Z",
    },
    {
      id: 4,
      title: "UPAA Baguio–Northern Luzon Chapter Announces Mentorship Program for Graduating Seniors",
      contentSummary:
        "Senior students in the sciences, social sciences, and humanities can now pair with experienced alumni mentors across industry and public service.",
      content:
        "The UPAA Baguio–Northern Luzon Chapter, in partnership with the Alumni Relations Office, has formally opened applications for its 2026 Alumni-Student Mentorship Program.\n\nOver eighty alumni professionals from software engineering, environmental research, education, law, and media have volunteered to mentor graduating students through career preparation workshops, portfolio critiques, and mock interviews.",
      imageUrl: "/assets/news-img/news_69fc615aa49157.63453971.png",
      image2: "",
      image3: "",
      createdAt: "2026-05-07T08:45:00Z",
    },
    {
      id: 5,
      title: "College of Science Alumni Receive National Research Excellence Citations",
      contentSummary:
        "Three UP Baguio BS Biology and BS Mathematics graduates were recognized for breakthrough work in biodiversity conservation and computational modeling.",
      content:
        "Three distinguished alumni of the UP Baguio College of Science were honored at this year's National Science and Technology Week awards.\n\nTheir collaborative studies on montane forest biodiversity and climate resilience modeling in Northern Luzon have informed regional conservation policies and opened new research fellowships for current UPB undergraduates.",
      imageUrl: "/assets/news-img/news_69fd39ec0eabb0.01711193.png",
      image2: "",
      image3: "",
      createdAt: "2026-05-03T16:00:00Z",
    },
    {
      id: 6,
      title: "Call for Nominations: 2026 Outstanding UP Baguio Alumni Awards",
      contentSummary:
        "The Alumni Relations Office invites chapters, faculty, and graduates to nominate alumni demonstrating exemplary service and leadership.",
      content:
        "Nominations are now open for the 2026 Outstanding UP Baguio Alumni Awards across categories including Public Service, Science & Technology, Arts & Culture, Community Empowerment, and Young Achiever.\n\nNomination packets may be submitted through the Alumni Relations Office at the Iskolar ng Bayan Building or via email to alumni.upbaguio@up.edu.ph.",
      imageUrl: "/assets/aro_upb.jpg",
      image2: "",
      image3: "",
      createdAt: "2026-04-28T11:00:00Z",
    },
    {
      id: 7,
      title: "UPB Iskolar ng Bayan Building Hosts Alumni Chapter Leadership Summit",
      contentSummary:
        "Chapter presidents from Luzon, Visayas, Mindanao, and overseas networks convened to align community outreach projects for 2026–2027.",
      content:
        "Regional and international alumni chapter officers met at the UP Baguio campus to coordinate upcoming scholarship drives, regional networking mixers, and disaster response partnerships.\n\nParticipants also reviewed the latest tracer analytics to identify emerging alumni hubs abroad.",
      imageUrl: "/assets/aro_inanglaya.jpg",
      image2: "",
      image3: "",
      createdAt: "2026-04-20T09:30:00Z",
    },
  ],
  featuredAlumni: [
    {
      id: 1,
      alumniName: "Dr. Elena M. Carino",
      batchYear: 2004,
      degreeName: "BS Biology, Magna Cum Laude",
      shortStory:
        "Dr. Elena Carino leads highland watershed conservation initiatives across the Cordillera Administrative Region. After completing her doctorate in environmental ecology, she returned to Baguio to establish community-based biodiversity monitoring stations that train local youth and UPB interns in ecological fieldwork.",
      imageUrl: "/assets/alumni-img/alumni_69fb921726a1d6.50460508.jpg",
      createdAt: "2026-05-07T10:00:00Z",
    },
    {
      id: 2,
      alumniName: "Atty. Marco Antonio Reyes",
      batchYear: 2010,
      degreeName: "BA Social Sciences (History – Economics)",
      shortStory:
        "A dedicated public interest lawyer and indigenous peoples' rights advocate, Atty. Marco Reyes has represented highland communities in landmark environmental and ancestral domain cases. He regularly returns to UP Baguio as a guest lecturer in ethics and governance.",
      imageUrl: "/assets/alumni-img/alumni_69fb7cef09c2f3.90580757.png",
      createdAt: "2026-05-06T14:20:00Z",
    },
    {
      id: 3,
      alumniName: "Engr. Clarissa D. Villanueva",
      batchYear: 2015,
      degreeName: "BS Computer Science",
      shortStory:
        "Clarissa co-founded a civic technology lab building open-source disaster warning platforms deployed by municipalities throughout Northern Luzon. Under her mentorship, more than twenty UP Baguio CS graduates have launched careers in software engineering and data science.",
      imageUrl: "/assets/alumni-img/alumni_69fb8ef92509b3.54274166.png",
      createdAt: "2026-05-05T11:45:00Z",
    },
    {
      id: 4,
      alumniName: "Prof. Rafael T. Mendoza",
      batchYear: 1998,
      degreeName: "BA Communication",
      shortStory:
        "An award-winning documentary filmmaker and journalism educator, Prof. Rafael Mendoza has chronicled highland oral histories and regional cinema for over two decades. His works have screened at international film festivals and inspired a generation of UPB storytellers.",
      imageUrl: "/assets/alumni-img/alumni_69fb66fb7c3882.00714745.png",
      createdAt: "2026-05-04T09:10:00Z",
    },
    {
      id: 5,
      alumniName: "Dr. Sofia Isabel Bautista",
      batchYear: 2012,
      degreeName: "BS Mathematics, Cum Laude",
      shortStory:
        "Specializing in epidemiological modeling and public health analytics, Dr. Sofia Bautista advises regional health agencies across Southeast Asia on data-driven healthcare resource planning while funding annual textbook grants for UPB math majors.",
      imageUrl: "/assets/alumni-img/alumni_69fb18ff18bf65.55580294.jfif",
      createdAt: "2026-05-02T16:30:00Z",
    },
  ],
  albums: [
    {
      id: 1,
      title: "UP Baguio Grand Alumni Homecoming 2026",
      eventDate: "2026-05-08",
      coverImageUrl: "/assets/album-img/img_69fd5f010e34b2.72174342.jpg",
      createdAt: "2026-05-08T12:00:00Z",
      photos: [
        {
          id: 1,
          albumId: 1,
          imageUrl: "/assets/album-img/img_69fd5f010e34b2.72174342.jpg",
          caption: "Morning Oblation Plaza gathering with returning alumni batches",
          createdAt: "2026-05-08T12:01:00Z",
        },
        {
          id: 2,
          albumId: 1,
          imageUrl: "/assets/album-img/img_69fd5f010e35f4.35407500.jpg",
          caption: "Inang Laya courtyard fellowship reception",
          createdAt: "2026-05-08T12:02:00Z",
        },
        {
          id: 3,
          albumId: 1,
          imageUrl: "/assets/album-img/img_69fd5f010e3332.74291000.jpeg",
          caption: "Keynote forum at the UPB Auditorium",
          createdAt: "2026-05-08T12:03:00Z",
        },
        {
          id: 4,
          albumId: 1,
          imageUrl: "/assets/album-img/img_69fd5f010e3109.77813990.jpeg",
          caption: "Batch jubilarians photo opportunity",
          createdAt: "2026-05-08T12:04:00Z",
        },
      ],
    },
    {
      id: 2,
      title: "Campus Heritage & Oblation Walk",
      eventDate: "2025-11-18",
      coverImageUrl: "/assets/album-img/img_69f0d5f91cd3c9.90788796.jpg",
      createdAt: "2025-11-18T10:00:00Z",
      photos: [
        {
          id: 5,
          albumId: 2,
          imageUrl: "/assets/album-img/img_69f0d5f91cd3c9.90788796.jpg",
          caption: "Oblation statue bathed in morning Baguio sunlight",
          createdAt: "2025-11-18T10:05:00Z",
        },
        {
          id: 6,
          albumId: 2,
          imageUrl: "/assets/album-img/img_69f0d5f91cd1b8.33427758.jpg",
          caption: "Iskolar ng Bayan Building facade",
          createdAt: "2025-11-18T10:06:00Z",
        },
        {
          id: 7,
          albumId: 2,
          imageUrl: "/assets/album-img/img_69f0d5f91ccf11.30253351.jpg",
          caption: "Alumni volunteers along Governor Pack Road",
          createdAt: "2025-11-18T10:07:00Z",
        },
        {
          id: 8,
          albumId: 2,
          imageUrl: "/assets/album-img/img_69f0d5f91cc920.96017937.jpeg",
          caption: "Museo Kordilyera tour stop",
          createdAt: "2025-11-18T10:08:00Z",
        },
      ],
    },
    {
      id: 3,
      title: "Alumni Leadership & Mentorship Summit",
      eventDate: "2025-07-24",
      coverImageUrl: "/assets/album-img/img_69f0d6321be427.65669267.jpeg",
      createdAt: "2025-07-24T15:00:00Z",
      photos: [
        {
          id: 9,
          albumId: 3,
          imageUrl: "/assets/album-img/img_69f0d6321be427.65669267.jpeg",
          caption: "Chapter officers roundtable workshop",
          createdAt: "2025-07-24T15:05:00Z",
        },
        {
          id: 10,
          albumId: 3,
          imageUrl: "/assets/album-img/img_69f15f3ce9a684.03709110.jpeg",
          caption: "Mentorship breakout session with graduating seniors",
          createdAt: "2025-07-24T15:10:00Z",
        },
        {
          id: 11,
          albumId: 3,
          imageUrl: "/assets/album-img/img_69f0b6a87adaa2.24260227.jpg",
          caption: "Closing remarks and commitment signing",
          createdAt: "2025-07-24T15:15:00Z",
        },
      ],
    },
    {
      id: 4,
      title: "ARO Community Outreach & Recognition Night",
      eventDate: "2024-10-12",
      coverImageUrl: "/assets/album-img/img_69f0b39b2cc6f3.27515482.png",
      createdAt: "2024-10-12T18:00:00Z",
      photos: [
        {
          id: 12,
          albumId: 4,
          imageUrl: "/assets/album-img/img_69f0b39b2cc6f3.27515482.png",
          caption: "Scholarship grant awarding ceremony",
          createdAt: "2024-10-12T18:05:00Z",
        },
        {
          id: 13,
          albumId: 4,
          imageUrl: "/assets/album-img/img_69f0b562dbd349.02849068.png",
          caption: "Community book drive turnover",
          createdAt: "2024-10-12T18:10:00Z",
        },
        {
          id: 14,
          albumId: 4,
          imageUrl: "/assets/album-img/img_69f0b562dc2b71.87465512.png",
          caption: "Cultural night performance by UPB student groups",
          createdAt: "2024-10-12T18:15:00Z",
        },
      ],
    },
  ],
};

const outputs = {
  "reference.json": reference,
  "alumni.json": alumni,
  "addresses.json": addresses,
  "alumni_addresses.json": alumniAddresses,
  "educational_attainments.json": educationalAttainments,
  "employments.json": employments,
  "alumni_employment_statuses.json": alumniEmploymentStatuses,
  "alumni_memberships.json": alumniMemberships,
  "content.json": content,
};

for (const [filename, data] of Object.entries(outputs)) {
  const outPath = path.join(fixturesDir, filename);
  fs.writeFileSync(outPath, JSON.stringify(data));
}

console.log("Generated mock fixtures from 01-init.sql:");
console.log(`  alumni: ${alumni.length}`);
console.log(`  addresses: ${addresses.length}`);
console.log(`  alumni_addresses: ${alumniAddresses.length}`);
console.log(`  educational_attainments: ${educationalAttainments.length}`);
console.log(`  employments: ${employments.length}`);
console.log(`  alumni_employment_statuses: ${alumniEmploymentStatuses.length}`);
console.log(`  alumni_memberships: ${alumniMemberships.length}`);
console.log(`  news: ${content.news.length}, featuredAlumni: ${content.featuredAlumni.length}, albums: ${content.albums.length}`);
