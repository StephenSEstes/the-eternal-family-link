# Famailink product assessment and priorities

**December 27, 2026 · Baseline for product reviews**

Steve's direction is to let **ordinary family conversations and photos automatically build private family histories, with no ads**. The priorities below are recommendations for review. They do not approve a new interface, data model, permission change, production rollout or pricing plan.

**After the Family First prototype review.** Use the [phased implementation plan](IMPLEMENTATION-PLAN.md) for the current delivery sequence. The original market assessment and ranking below remain the baseline. Start with a narrow Home improvement that makes it easy to respond to family. Then demonstrate that an ordinary conversation can become a memory with a verifiable source.

## Home priorities and AI

1. Put unread direct messages first, followed by unread group conversations.
2. Show eligible events, birthdays and anniversaries in date order. Keep other family communications ahead of discovery cards.
3. Offer memories and useful discoveries, then optional interviews and games. Allow members to choose a path directly. Keep messages and dates reachable throughout.

Use opt-in, on-device learning for optional suggestions. Honor existing sharing rules, never infer permission from behavior and never use personal content for advertising. Keep read-state tracking for Share separate from personalization. Members can turn learning off and erase learned preferences.

The recommended starting point has **$0 in model API charges for ranking**. If live text generation later proves worthwhile, treat $0.05–$0.10 per monthly active member as a provisional planning allowance. The [cost model](IMPLEMENTATION-PLAN.md#monthly-cost-model) distinguishes measured usage, illustrative rates and costs outside that allowance.

**Market recommendation.** Start with the relative who already collects photos or answers questions about them. Let the rest of the family keep using their preferred chat. Test whether one photo and a few replies can become a story the family can find, explain and keep. Privacy and freedom from advertising are commitments. Whether they drive purchase is an open question.

## What a family should get

A sister posts a photograph. Her uncle replies, “I took that at Dad's graduation in Oxford. I think it was 1964.” Years later, an authorized relative looking through Dad's history can find the original photo, read the uncle's words, see that the year is uncertain and return to the conversation. Nobody had to transcribe the exchange into a second application.

That is the product test. **Can a family recover the story, its source and the original photo without doing the work twice?** A second test matters just as much. Can a person outside the intended audience learn anything about this exchange from a profile, search result, notification, generated story or export?

### What automatic means

- **Capture once.** Keep the original and its connection to the conversation. Organize eligible material using confirmed links and permitted context. Make the simplest path useful even when AI is off.
- **Preserve what was said.** Keep the contributor, date and source behind each detail. Distinguish an estimate from a confirmed fact. If two relatives remember different years, retain both accounts and invite clarification.
- **Keep people in control.** Ask before using optional analysis. Allow people to correct or decline suggestions. A tag, an inferred relationship or a generated biography cannot grant access. A private aside must not silently become a family-wide story.
- **Respect later changes.** Recheck permissions wherever material reappears. Define how removal, withdrawal, saved copies, deletion and legacy instructions interact before automating reuse. Explain what happens to copies already downloaded.
- **No ads, at any tier.** No sale of family data, advertising profiles or sponsored placements. Test whether families will pay for preservation, storage and useful outputs. Keep privacy controls available to everyone. A sponsor pays for service and gains no special right to read content.

## Honest assessment

If a new family had to choose today, I would expect Kunbaa to win on getting started, everyday coordination and browsing years of photos. Famailink's most promising strength appears later, when several relatives can turn an ordinary exchange into a useful historical record. We still ask someone to do too much of that work manually.

The [December release record](../docs/change-summary.md) documents deployed Settings and guided tours, Share, Photo Memories and original-file checks. The [photo editor](components/PhotoMemories.tsx) can apply a reply to a story, date or photographer credit. The [memory reader](lib/media/memories.server.ts) retrieves the five most recent replies for this editor, with names and text. The [evidence model](lib/media/memories.ts) can label a detail as coming from a reply. That label alone cannot take a reader back to the exact statement. Older replies remain in the conversation. A complete, attributed life history is still a goal.

### Where Kunbaa sets the benchmark

| Family need | What Kunbaa documents | What Famailink should learn or prove |
|---|---|---|
| Start with one relative | [Self-service setup](https://www.kunbaa.com/help/getting-started/set-up-your-family-space) and [a first visit with familiar photos](https://www.kunbaa.com/help/set-up-a-parent-or-grandparent) | Give the recipient an immediate reason to participate after secure activation. Measure unassisted success. |
| Enjoy the archive | [Moments](https://www.kunbaa.com/features/moments), [albums and annual reviews](https://www.kunbaa.com/help/albums-and-year-in-review) | Make old photos as easy to find as new ones. Test finding an event by the year it happened, even if the photo was uploaded yesterday. |
| Decide who sees it | [Wall audiences based on current relationships](https://www.kunbaa.com/help/who-can-see-a-post) | Individual exceptions could help. Test whether members can predict the audience before and after a new cousin joins. Profile settings and conversation membership are distinct. |
| Preserve and move history | [GEDCOM import](https://www.kunbaa.com/help/import-a-gedcom-file), [resizing of large photos](https://www.kunbaa.com/help/photos-videos-and-storage) and [support-assisted media export](https://www.kunbaa.com/help/getting-your-data-out) | Preserve original files and prove an authorized family can retrieve a usable copy with stories and attribution intact. |
| Bring a group from WhatsApp | [Participant import](https://www.kunbaa.com/help/import-a-whatsapp-group) helps build a tree | Famailink's [restricted pilot](README.md#whatsapp-import-pilot) can preserve selected chat history and attachments. Verify consent, sender attribution and recipients before wider use. |
| Decide whether to pay | [Free participation and household subscriptions](https://www.kunbaa.com/pricing) | Test a shared family archive across households. Measure purchases, repeat use and costs separately. |

These comparisons use vendor documentation and our release evidence. We have no controlled head-to-head usability results. An undocumented competitor capability is unknown. Downloads alone cannot establish retention, paid adoption or profitability.

## What the market evidence changes

The initial commercial lens here is the United States. Geography matters. UK attitudes and multinational switching behavior offer useful counterexamples, but neither estimates US demand. The sources below measure different things and cannot be combined into a market-size estimate.

| Evidence available December 27, 2026 | Implication and limit |
|---|---|
| [Pew Research Center, 2026](https://www.pewresearch.org/internet/fact-sheet/social-media/) surveyed 5,511 US adults. 33% reported using WhatsApp, including 39% of adults aged 30–49 and 20% of those 65 and older. | A WhatsApp-only acquisition strategy would miss many prospective contributors. Support ordinary photo sharing and invitations independently of chat import. Usage tells us little about trust. |
| [Harris Poll UK](https://www.theharrispoll.co.uk/media/uk-consumers-distrust-meta-but-feel-too-dependent-on-digital-platforms-to-leave) found that 30% of 1,000 UK adults trusted Meta to act responsibly or in users' interests. In a [separate February 2026 survey for Sprout Social](https://media.sproutsocial.com/uploads/2026/03/Sprout-Social-Q1-2026-Pulse-Survey_-UK-Data-Analysis.pdf#page=2), WhatsApp ranked highest among named platforms on trust at 46% of 1,000 UK social media users. | Company reputation and service preference can differ. The surveys used different questions and populations. Neither supports a claim that most families distrust WhatsApp or would switch for privacy. |
| [Caught in the Network](https://pure.au.dk/ws/files/275028072/Caught_in_the_Network_authorversion_498_.pdf) followed 1,525 WhatsApp users in Mexico, Spain, South Africa and the UK around the 2021 privacy policy change. By May, 27% reported using other apps more, while only 16% used WhatsApp less. | Trying a second app can coexist with continued WhatsApp use. Test adding value for one organizer before asking a whole family to move. This was a particular policy event, not a current churn estimate. |
| [Ipsos, 2021](https://www.ipsos.com/en-us/majority-americans-think-knowing-their-ancestry-important) surveyed 1,026 US adults. 70% valued knowing their family history. Only 33% said they or a close blood relative had researched ancestry online. | Interest is broader than active research. The survey does not explain the difference or establish willingness to pay. Test whether eliminating repeated transcription helps. |
| A [2010 retrieval study](https://eprints.whiterose.ac.uk/id/eprint/10334/) found that 18 parents missed nearly 40% of requested older family pictures. [Google Photos](https://support.google.com/photos/answer/15235862?hl=en-001) now supports searches by people, objects and places. | This small study predates modern phone libraries. Benchmark against today's tools. Measure whether someone can also recover who explained a photo, what they said and how sure they were. |
| [Storyworth reports](https://welcome.storyworth.com/blog/important-life-events-examples) over 40 million stories and a million printed books since 2013. Its [plans](https://welcome.storyworth.com/storyworth-pricing) include a physical book. | This vendor-reported volume makes a finished family keepsake worth testing. It does not reveal unique customers, subscription renewal or demand for Famailink. Compare a one-time purchase with ongoing preservation. |

**Priority adjustment.** Keep the invitation and trust work first. Move the smallest complete conversation-to-history example from rank 6 into the first Memories trial. Test everyday texting and a short family game early, alongside that example. Postpone a broad Home redesign, bulk WhatsApp migration and automated biography writing until we know families can retrieve and value one attributed story. The original ranking below records the assessment of weaknesses. The sequence reflects what to test first.

## What could bring people back every day?

Family history is the lasting benefit. **A message from someone you care about is a reason to open Famailink today.** A game might give someone a reason to start that conversation when there is no family news. Daily use is a hypothesis. A relative who makes a valuable contribution once a week still belongs in the product.

### First choice: make Share as easy as texting

[YouGov's February 2026 US survey](https://yougov.com/en-us/articles/54176-how-americans-communicate-in-2026-the-rise-of-messaging-ai-trends) of 2,442 adults found 85% used messaging multiple times a week, including 83% of Baby Boomers and older adults. [Pew's survey of parents with young adult children](https://www.pewresearch.org/short-reads/2024/03/21/among-parents-with-young-adult-children-some-dads-feel-less-connected-to-their-kids-than-moms-do/) found 81% of mothers and 63% of fathers texted their young adult child at least several times a week. Frequent texting does not establish daily demand for another app.

Compare a real task in Share with the participant's usual texting app. Start a private exchange from a relative or photo, send a short message or picture without organizing a group first, open the alert, reply and find the exchange later. Measure time, wrong-recipient risk, missed alerts and whether anyone starts a second exchange voluntarily. Ordinary logistics should stay ordinary. “I'm running ten minutes late” has little place in a biography.

Distinguish in-app texting from carrier SMS. Test the in-app path first. Separately explore whether an opt-in text invitation with a neutral link would help nonmembers. Keep private content out of the invitation. Any future SMS delivery, reply ingestion or history reuse needs separate review and authorization.

### Second choice: try one game that starts a conversation

[AARP's 2026 US study](https://www.aarp.org/press/releases/2026-10-22-aarp-gaming-study/) reports that 22% of adults aged 50 and older play video games daily. Among older players, 79% usually play alone. The [Entertainment Software Association](https://www.theesa.com/resources/essential-facts-about-the-us-video-game-industry/2026-data/) reports that 52% of parents who play video games play with their children weekly. These are different populations. Together they suggest testing a game people can play independently and discuss later. [Kunbaa already offers a shared word game](https://www.kunbaa.com/help/play-the-word-game-on-your-tv).

**Trial idea — Which came first?** Offer two permitted photos with confirmed, nonoverlapping dates. Each relative can guess privately in under a minute, see the answer and optionally share a recollection in the original authorized conversation. Someone remembers the red car was borrowed for the wedding. That reply can enrich the story. A guess is never evidence. If dates are uncertain, invite a memory without scoring it.

Use only photos and details the player can already see. A shared challenge needs a common authorized audience for every clue, answer and image. Recheck access before each reveal. Skip ineligible pairs. Keep points, rankings and notifications optional. Avoid exposing hidden relatives through answer choices. Offer a simple conversation starter when a new family has too few photos.

### Test whether the game earns a place

After a usability trial, compare four weeks of improved texting alone with improved texting plus the optional game. Assign whole consenting families to one condition, balance for prior activity and archive size, and keep notification frequency comparable. A small pilot gives directional evidence. Do not treat the 12-pair retrieval exercise as a retention experiment.

- **Primary measure.** Count distinct days per family per week on which two different relatives exchange a message and reply. Report the median, the distribution and the change from baseline. Track individual contributors separately so one active pair cannot stand in for everyone.
- **Durable value.** Count exchanges that add a useful detail to a memory and whether a different authorized person can find it the following week. Review outcomes with consent without collecting message bodies in analytics.
- **Decision.** Look for a sustained gain in reciprocal days in weeks three and four, with no decline in useful contributions or privacy confidence. Check muting, opt-outs, misdirected posts and unsolicited reminders. More opens or game completions alone do not justify expansion. If replies rise only in week one, test an occasional family activity instead of a daily game.

### WhatsApp, trust and the family record

Steve suspects some families distrust WhatsApp and doubt they can turn a long chat into a lasting family history. **Test trust and historical usefulness separately.** We do not yet know how common either concern is.

WhatsApp documents [end-to-end encryption for personal messages and calls](https://faq.whatsapp.com/820124435853543/) and [chat export](https://faq.whatsapp.com/1180414079177245?cms_platform=android). Meta describes [ads in the Updates tab](https://about.fb.com/news/2025/06/helping-you-find-more-channels-businesses-on-whatsapp/) and says personal messages do not determine ads. Do not claim that WhatsApp reads private chats for advertising or that Famailink offers stronger encryption. A private audience, an ad-free business model and end-to-end encryption are different promises.

Ask families to find an old photograph in the tool they already use, identify who explained it and reconstruct the event. Record the time, missing context and whether they can keep a useful copy. Then ask what they would hesitate to share, who they expect can read it, and what happens if a member leaves. Let people use fictional examples. Include satisfied WhatsApp users and test whether families prefer keeping their existing chat alongside Famailink.

### First research decision

Recruit 12 independent organizer–relative pairs for a directional study, including six who use WhatsApp for family communication and six who use other tools. Use two comparable fictional family exchanges, alternate which tool goes first and have a different relative retrieve the story a week later. Count manual steps at capture as well as retrieval time. Score the correct photo, speaker, event, uncertain date and permitted audience separately. Ask about trust without naming a service first. A split sample this small cannot measure national attitudes.

Proceed to a larger trial if at least eight pairs recover more correct context with Famailink than with their current tools, without extra transcription or any unauthorized disclosure. If existing tools do as well, investigate the failures before investing in broader search. If families enjoy the result but only want it once, test a keepsake purchase before committing to a subscription. These are proposed decision rules, not observed outcomes.

## Ranked weaknesses and the next work

The ranking reflects customer impact. Start privacy, recovery and independent-family design immediately, in parallel with the pilot. They gate expansion regardless of rank.

| Rank | Weakness and cause | Next work and evidence of improvement |
|---|---|---|
| 1 | Joining depends on an existing network and coordinated invitations. | Complete the three-person pilot. Observe an invited relative opening the intended private photo, responding and returning unaided. Test expired links and recovery. |
| 2 | We have little evidence that families return without the organizer's prompting. | Test relevant updates, unanswered questions and rediscovered memories on Home. Count distinct contributors and voluntary returns after 30 days. |
| 3 | Good photo tools are scattered across Share, Home and profiles. | Prototype a searchable Memories library. Find a photo by person, place or event date and return to its conversation. |
| 4 | People must understand too many settings to predict who sees what. | Test five unaided tasks on phones. Open a photo, identify someone, send privately, find a birthday and share with selected relatives. Compare predicted and actual recipients. |
| 5 | Device reliability remains insufficiently verified. | Test real iPhones and Android phones with locked screens, interrupted uploads, recovery, rotation and alert links. Record failures by device and repeat after fixes. |
| 6 | The history still depends on manual copying and loses precise attribution. | Build one complete example from an ordinary exchange. Retrieve the exact source after many later replies, retain a disagreement and honor revocation. |
| 7 | Typing and sign-in can discourage valuable contributors. | Test spoken answers with original audio, editable transcripts and clear consent. Compare completion with typing. |
| 8 | Rich privacy controls and backups have yet to prove every required outcome. | Test unrelated families, contact privacy and revoked access. Restore records and original media together in isolation. Confirm deleted or restricted content stays protected. |
| 9 | Bringing a family's history in and taking it out requires help. | Test GEDCOM, bulk photos, duplicate review and an authorized export that opens independently. Verify attribution and originals survive. |
| 10 | An unrelated customer cannot start and manage a paid family independently. | Verify family isolation, self-service registration, recovery, support, billing, cancellation, succession and cost per family before scaling. |

## Proposed sequence and measures

1. **Prove the basics.** Follow the three-person family pilot in the local planning notes (`docs/famailink-pilot.md`). For eight essential tasks, seven successes fall short of 90%. Require all essential and privacy checks, a verified restore, no open critical or high issues, mean scores of at least 4/5 each for ease, reliability and privacy confidence, and Steve's approval before expansion.
2. **Make one memory work end to end.** Test texting from a photo, a relative's reply, a correction, a later search and a permission change. Try one optional game as a conversation starter. If families benefit, compare the existing navigation with a prototype of Home, Share, Memories and Family Tree. Review the prototype before deciding on navigation or implementation.
3. **Build depth where families value it.** Add voice, source-linked timelines, missing-history questions and editable biographies in that order if the evidence supports it. Test the same tasks with the same fictional family in Kunbaa.
4. **Test commercial demand.** Once the safeguards are proven, invite 20 independent families into a paid pilot. Measure actual purchases and retention. Keep commercial planning underway during the earlier work.

### Proposed targets for the larger pilot

| Measure | Target |
|---|---|
| Invitations completed | At least 90% of invited participants, with at least 80% completing unaided |
| First contribution | Median registration under two minutes and a meaningful contribution within five minutes of joining |
| Repeat participation | At least 12 of 20 families contribute again in days 22–30 without coordinator prompting |
| Breadth of participation | At least 12 of 20 families have three or more contributors during the first month |
| Willingness to pay | At least 6 of 20 families actually purchase |
| Comparative preference | At least 70% of testers who try both products prefer Famailink for collaborative history |

Report counts, dropouts, blocked attempts and reasons alongside percentages. These are hypotheses for a small pilot, not measured performance or industry norms. Collect only necessary task outcomes. Keep private conversations and photos out of analytics.

**Proposed reliability targets.** Measure successful uploads of supported photos (99% or better) and videos (98% or better), eligible notifications received within 60 seconds (95% or better), warm start under two seconds and fewer than one unexpected sign-out per 100 sessions. Report the number of attempts and device mix. A few successful trials cannot establish these rates. Any unauthorized disclosure stops expansion.

**Defer** general-purpose AI chat, video calls, location tracking, a full games catalog, elaborate event planning and paid advertising. Reconsider native apps when real device tests demonstrate a need. Hold automated facial recognition until consent and privacy requirements are resolved.

**Monthly review.** Record what Kunbaa improved, what customers actually valued, where another competitor did better and which prior conclusion should change. Recommend an experiment only when it addresses a real family need. The deciding question is whether a family can recover more of its history with less effort while retaining control of who sees it.
