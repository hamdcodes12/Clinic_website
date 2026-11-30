# Photography sources and use

The website uses locally hosted, professionally photographed stock images from Pexels. The [Pexels license](https://www.pexels.com/license/) and [commercial-use guidance](https://help.pexels.com/hc/en-us/articles/360042295214-Can-I-use-the-photos-and-videos-for-a-commercial-project) permit free use on a commercial website without attribution. Reviewed 2026-11-27. Pexels prohibits implying that photographed people or brands endorse this clinic. All stock images are identified as representative photography on the site. They are not MS Physio Hub clinicians, patients, premises, or evidence of clinical outcomes.

Each image was downloaded from `images.pexels.com`, resized, lightly desaturated, and encoded locally as 1800px and 720px WebP files by `scripts/prepare-stock-images.mjs`. The site loads the appropriate size with `srcset`. No runtime dependency on external image URLs is required.

The current gray-and-white brand theme applies a grayscale CSS treatment to these representative stock photographs. The locally stored source files remain available for future clinic-approved color grading.

| Local name | Placement | Pexels source | Photographer |
| --- | --- | --- | --- |
| `hero-connection` | Homepage hero | [Therapist assisting a patient with a prosthetic leg](https://www.pexels.com/photo/a-woman-guiding-a-man-on-his-physical-therapy-6111585/) | Kampus Production |
| `philosophy-care` | Philosophy | [Physiotherapist showing exercises to patient](https://www.pexels.com/photo/physiotherapist-woman-showing-exercises-to-patient-5793918/) | Yan Krukau |
| `sports-rehab` | Sports rehabilitation | [Physiotherapist instructing patient](https://www.pexels.com/photo/physiotherapist-instructing-patient-20860594/) | Funkcinės Terapijos Centras |
| `orthopedic-care` | Orthopedic physiotherapy | [Physiotherapist massaging knee](https://www.pexels.com/photo/physiotherapist-massaging-knee-20860607/) | Funkcinės Terapijos Centras |
| `neurological-rehab` | Neurological rehabilitation | [Woman exercising in a rehabilitation room](https://www.pexels.com/photo/woman-in-rehabilitation-exercising-in-a-bright-room-25596776/) | Ahmet Kurt |
| `cardiac-movement` | Cardiac rehabilitation (general supervised exercise only) | [Older man exercising with a trainer](https://www.pexels.com/photo/a-man-pulling-an-equipment-while-listening-to-his-trainer-standing-beside-him-6922145/) | Kampus Production |
| `recovery-journey` | Recovery journey | [Physiotherapist exercising with a patient](https://www.pexels.com/photo/physiotherapist-exercising-with-a-patient-20860617/) | Funkcinės Terapijos Centras |
| `booking-care` | Booking page | [Physical therapist assisting patient](https://www.pexels.com/photo/physical-therapist-assisting-patient-in-rehab-session-31234755/) | Andrea Prochilo |
| `journal-visit` | First visit article | [Physiotherapist helping a patient exercise](https://www.pexels.com/photo/physiotherapist-helping-a-patient-exercise-his-back-20860615/) | Funkcinės Terapijos Centras |
| `journal-goals` | Goal setting article | [Wrist exercise](https://www.pexels.com/photo/close-up-of-physiotherapy-wrist-exercise-session-30483021/) | Cansu Hangül |

The clinic gallery starts empty, and specialist profiles have no stock portraits. Only genuine, verified client-provided photographs should be published there. The former AI-generated images were removed from deployed assets.
