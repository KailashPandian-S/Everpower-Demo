# Everpower homepage decisions

## Who the page is for

Commercial owners need to coordinate fit-out work around opening day. Industrial teams need to know that equipment loads, distribution and handover have an owner. Architects and premium residential clients need coordinated concealed routes, finish details and controls. The page leads with the first two audiences and gives residential visitors their own route through the sector control.

## Why each section is where it is

| Section | Buyer question | Design decision |
| --- | --- | --- |
| Hero | Can this team handle my project? | The rotating slogan introduces early planning and load-based design. The service description and consultation button stay in place so buyers can understand the offer or act immediately. |
| Client logos | Have other businesses worked with them? | Seven transparent logos copied from Everpower’s client sheet follow the hero. “Trusted by” identifies the relationship. The white strip gives the original logo colors a common background. |
| Services | Do they cover my scope? | Five short descriptions reveal technical detail on demand. A visitor can compare divisions without working through five long descriptions. |
| Sectors and utility plan | Do they understand a site like mine? | Industrial, commercial and residential controls change both the written scope and the schematic. Lighting, equipment and utility paths make coordination easier to picture. The chosen sector carries into the inquiry. |
| Workflow | How will they reduce the risk of rework or surprises? | The five stages describe the decisions and outputs a project team can review, including an itemized BOQ, a schedule and testing records. The schedule description explains where the internal project app contributes. |
| Contact | What do I have to do to start? | The form asks for the details needed for a useful first conversation. Visitors at an earlier stage can call, start a direct chat or leave the project note blank. The page shows that the outgoing draft still needs their review and send action. |

The placement is a design judgment based on the buyer brief. It has not been measured with live conversion data.

## Motion references

- **A06 and A28** informed the upward reveal and masked hero reel. The first word stays anchored. The exact original “Pro” wording was adapted to explain Everpower’s offer on first sight.
- **A02** informed the seamless client marquee. Each mark fades in and out as a whole within the strip, and the animation recalculates its bounds when the strip resizes. The seven marks share one accessible list.
- The Living Architecture reference supplies the seven floors, glass materials, vertical reveal, hover and click distances, and power, water and fan movement for the hero. hero-tower.js renders transparent Canvas above the existing Ambient Energy Grid. index.html and styles.css fit the model beside the existing headline, and content.js supplies the translated floor labels and controls. The site offers a single Expand or Assemble button. The supplied reference still contains the development controls for replay and individual systems.
- **A14 and A15** informed the service-card lift and CTA light sweep. These respond to interaction so they draw attention during a decision.
- **A55** informed the furnished utility plan, with an industrial view by default and matching views for commercial and residential visitors.
- The client strip rolls automatically during normal viewing. Visitors who enable reduced motion see the seven logos in a static grid.
- The approved Ambient Energy Grid replaces the hero and contact grid patterns and continues behind the dark sections. The reference CSS and Canvas script are in ambient-grid.css and ambient-grid.js. index.html loads both, and styles.css clears the opaque section backgrounds that covered the grid. The white client strip and opaque content panels preserve their existing surfaces.

## Launch configuration

- The site is static and uses no added JavaScript libraries. It uses the existing company logo, the supplied client logos and the procedural tower illustration.
- WhatsApp and email are visitor-reviewed drafts. Automatic dual-channel delivery needs an authorized notification endpoint. Visitor analytics needs a configured property or backend. The in-page assistant uses curated answers in English, Tamil and Hindi.
- The supplied cost and timeline percentages have no measurement details in the reference files. The page explains the estimating process and deliverables without publishing those figures as promises.

[W3C guidance on pausing moving content](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)


## Verification

Local Chromium checks covered desktop and mobile, layout at 320–1440 pixels in all three languages, upward reel motion and its loop point, reduced motion, mobile navigation, service dialogs, utility controls, workflow panels, inquiry validation and WhatsApp/email draft contents. No test inquiry was sent.

Ambient grid integration passed Chromium checks at 1440×900 and 390×844. The reduced-motion canvas matched the supplied preview pixel for pixel at both sizes. Checks covered a single fixed canvas, resizing, DPR capped at 2, hidden-tab pause and resume, scroll navigation, contact draft creation, and teardown. On the test machine, p95 Canvas draw time was 10 ms at the desktop size and 6 ms at the mobile size.

Hero tower checks in Chromium covered the entry reveal and assembly, 65% hover, all four click distances, pointer exit, outside click, Escape, and keyboard expansion from a partially locked state. Touch and fit passed at 320, 390, and 768 px. The canvas remained static in reduced-motion mode, redrew after a language change, and paused in a hidden tab. The tower’s p95 draw time was 4.3 ms in the 390 px headless Chromium check.

The borderless hero revision enlarges the model and reduces the full floor gap to 1.2 model units. Chromium measurements at 320, 390, 768, 1024, and 1440 px showed a 14–17% wider assembled building and 11–14% less vertical expansion travel. The full tower fit at all five widths, and the caption and control had zero border width.
