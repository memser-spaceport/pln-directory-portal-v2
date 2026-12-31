import { ActivitiesData } from '../types';

export const activitiesData: ActivitiesData = {
  hero: {
    title: 'Build the Network, Collect PLAA Points',
    description: `You’re already contributing to the growth of the Protocol Labs Network. Complete the activities below to have your contributions recognized as PLAA points—a way to track and celebrate your participation in the community. Click any activity to view details and discover new ways to get involved.`,
    note: '',
  },
  activities: [
    // ─── Repeatable ───────────────────────────────────────────────────────────
    {
      id: 'contribute-forum-response',
      category: 'Knowledge Sharing',
      activity: 'Thoughtful Responder',
      networkValue: 'Write a thoughtful, substantive response to a forum post',
      points: '250',
      frequency: 'Repeatable',
      verificationType: 'Manual Review',
      cta: 'confirm',
      popupContent: {
        title: 'Thoughtful Responder',
        overview:
          'Write a thoughtful, substantive response to an existing LabOS Forum discussion that moves the conversation forward. Strong responses should generally be geared towards creating the opportunity for further and deeper responses.',
        networkBenefits:
          'Sharing knowledge and experience through thoughtful forum posts, office hours, and published resources is core to the knowledge sharing that builds a stronger PL Network.',
        rules: [
          'Responses must do at least one of the following: add meaningful insight, ask a sharp follow-up question, share relevant personal or professional experience, or introduce useful evidence, context, or interpretation',
          'Responses must be posted by a human user, not an agent',
          'Only responses posted within 7 business days of the original thread will count',
          'Responses will be reviewed by the PLAA Working Group before points are awarded',
        ],
        links: [{ text: 'LabOS Forum', url: '/forum?cid=0' }],
      },
    },
    {
      id: 'quick-conversationalist',
      category: 'Knowledge Sharing',
      activity: 'Quick Conversationalist',
      networkValue: 'You were quick to respond to a forum post and kept the momentum going',
      points: '50',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Quick Conversationalist',
        overview:
          'You were quick to respond to a forum post. That keeps the conversation flowing and helps the LabOS forum feel more alive and dynamic.',
        networkBenefits:
          'Keeps forum discussions active while the topic is timely and increases the chance that questions turn into useful exchanges.',
        rules: [
          'The qualifying response must be posted shortly after the original forum post while the discussion is still active',
          'The response must be substantive enough to keep the conversation moving',
        ],
        links: [{ text: 'forum post', url: '/forum?cid=0' }],
      },
    },
    {
      id: 'host-office-hours',
      category: 'Knowledge Sharing',
      activity: 'Host Office Hours',
      networkValue: 'Host office hours where you share your expertise with PL Network members',
      points: '100',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Host Office Hours',
        overview:
          'Host live sessions to share expertise, provide feedback, or collaborate with others in the network. These real-time connections not only share knowledge, but build stronger connections. Set yourself up to host office hours via your profile page.\n\nYou can host office hours through your PL Network profile. For meetings scheduled outside the Directory, add plaa-oh@plrs.xyz as an attendee to make the session eligible for automatic tracking.',
        networkBenefits:
          'Makes member expertise accessible and creates lightweight paths for feedback, collaboration, and mentoring across the network.',
        rules: [
          'Sessions must either be scheduled through the Directory or include plaa-oh@plrs.xyz as an attendee on the calendar invitation',
          'Each session must run for at least 15 minutes',
          'The tracking email must be added to the calendar invitation before the session occurs',
          'Cancelled, declined, duplicated, or unverified sessions are not eligible',
        ],
        links: [{ text: 'plaa-oh@plrs.xyz', url: 'mailto:plaa-oh@plrs.xyz' }],
      },
    },
    {
      id: 'book-office-hours',
      category: 'Knowledge Sharing',
      activity: 'Book Office Hours',
      networkValue: 'Book office hours with a PL Network member to get advice, feedback, or explore collaboration',
      points: '100',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Book Office Hours',
        overview:
          'Book an office hours session with another member of the PL Network to seek advice, get feedback, or explore opportunities for collaboration. Connect directly with network experts through their PL Network profiles.\n\nYou can book office hours through the PL Network Directory. For meetings scheduled outside the Directory, add plaa-oh@plrs.xyz as an attendee to make the session eligible for automatic tracking.',
        networkBenefits:
          'Encourages knowledge sharing, mentorship, and collaboration by connecting members with expertise across the network.',
        rules: [
          'Sessions must either be scheduled through the Directory or include plaa-oh@plrs.xyz as an attendee on the calendar invitation',
          'Each session must run for at least 15 minutes',
          'The tracking email must be added to the calendar invitation before the session occurs',
          'Cancelled, declined, duplicated, or unverified sessions are not eligible',
          'Points are awarded to the member booking and attending the session, not the host',
        ],
        links: [{ text: 'plaa-oh@plrs.xyz', url: 'mailto:plaa-oh@plrs.xyz' }],
      },
    },
    {
      id: 'comment-on-network-news',
      category: 'Knowledge Sharing',
      activity: 'Comment on News from the Network',
      networkValue: 'Upvote useful network news',
      points: '100',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Comment on News from the Network',
        overview:
          'Comment on useful, timely, or relevant news on the LabOS homepage to share your perspective and contribute to the network conversation.',
        networkBenefits:
          'Introduces members to a LabOS feature while encouraging thoughtful discussion, knowledge sharing, and additional context around news that matters to the network.',
        rules: [
          'Comment on an existing news post on the LabOS homepage',
          'The comment must add relevant context, perspective, insight, or a thoughtful response to the news post',
          'The comment must remain visible when completion is checked',
          'Each post may qualify only once per participant',
          'Participants may earn points once per month for completing this activity',
        ],
      },
    },
    {
      id: 'submit-deal-debrief',
      category: 'Knowledge Sharing',
      activity: 'Submit a Deal Debrief',
      networkValue: 'Share the lessons from a VC, M&A, or other deal through the PL Deal Debrief app',
      points: '250',
      frequency: 'Repeatable',
      verificationType: 'Manual Review',
      cta: 'submit',
      audience: 'pl-infra-members',
      popupContent: {
        title: 'Submit a Deal Debrief',
        overview:
          'Share the lesson, not just the deal. Submit a substantive debrief through the PL Deal Debrief app, drawing on your own perspective on a VC, M&A, or other deal. Explain what worked, what was challenging, and what others could learn (without disclosing confidential, privileged, or identifying deal information).',
        networkBenefits:
          'Builds a repository of practical deal knowledge that can inform reports and advice for network companies and PL Infra, helping them improve deal processes and outcomes.',
        rules: [
          'Submit all deal information for this activity through the Deal Debrief app and complete all required fields, using generalized, non-confidential information.',
          'Provide substantive information: meaningful context, insights, and reusable lessons from your own perspective. Empty, generic, or copied answers do not qualify.',
          'The Legal Ops team will review all deal information before you collect the 250 points. Submission alone does not guarantee points.',
          'Multiple people may submit the same deal, provided each person supplies unique answers representing their own perspective on that deal.',
          `Do not submit confidential or privileged information about any deal. Follow the app's guidance: no names, exact figures, dates, non-public diligence reports, third-party term sheets, documents subject to NDAs, or confidential links in your deal narrative. Do not submit information you are not authorized to share; if you cannot answer safely, do not submit it.`,
          'Providing confidential or privileged deal information will result in immediate point forfeiture and potential removal from the activity program.',
        ],
        ctaLink: '/pl-infra/ai-apps/cmtdebct4000otb4fqp4vyim8',
        links: [{ text: 'Deal Debrief app', url: '/pl-infra/ai-apps/cmtdebct4000otb4fqp4vyim8' }],
        disclaimer:
          'By submitting this activity, I warrant my submission is accurate, authorized, and breaches no confidentiality, securities, IP, or privacy obligation, and I release PL from all liability arising from it.',
      },
    },
    {
      id: 'network-introduction',
      category: 'Programs',
      activity: 'Make a Network Introduction',
      networkValue: 'Connect members or PL Network organizations',
      points: '500',
      frequency: 'Repeatable',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Make a Network Introduction',
        overview:
          'Facilitate meaningful introductions between individuals or teams that may lead to collaboration or partnership.',
        networkBenefits:
          'Creates new collaboration paths between members or teams that would otherwise stay disconnected.',
        rules: ['Must be a verified introduction between two parties with no prior contact'],
      },
    },
    {
      id: 'high-value-connector',
      category: 'Programs',
      activity: 'High Value Connector',
      networkValue: 'Your introduction led to big things for the members or orgs you connected',
      points: '1000',
      frequency: 'Repeatable',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'High Value Connector',
        overview:
          'You not only connected people, but that connection added outsized value to the PL Network. These kinds of high-leverage introductions are why the PL Network exist and why we created the Alignment Asset.',
        networkBenefits:
          'Incentivizes introductions that produce measurable outcomes such as advisors, partnerships, customers, or other network wins.',
        rules: [
          'Your connection led to a demonstrated, positive impact to the PL Network, like a new advisor, partnership, customer or other meaningful success',
          'Points are awarded based on the discretion of the PLAA WG',
        ],
      },
    },
    {
      id: 'respond-irl-gathering',
      category: 'Programs',
      activity: 'Attend an IRL Gathering',
      networkValue: 'RSVP to and attend a PL Network-related event',
      points: '100',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Attend an IRL Gathering',
        overview:
          'RSVP on the LabOS site to confirm your planned attendance at a PL Network-related event to help the organizers plan and strengthen the network.',
        networkBenefits:
          'Improves event participation data and supports better planning for in-person network gatherings.',
        rules: [
          `Respond "I'm Going" on the relevant event page via IRL Gatherings before attending to qualify for points`,
          `Click I'm Going -> Select Event -> Role: Attendee, and ensure you are listed as an Attendee on the event page through your directory profile`,
          'Must attend to receive points',
        ],
        links: [{ text: 'RSVP on the LabOS site', url: '/events/irl' }],
      },
    },
    {
      id: 'give-excellent-feedback',
      category: 'Projects',
      activity: 'Give Excellent Feedback',
      networkValue: 'You went above and beyond in giving thoughtful and actionable feedback',
      points: '100',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Give Excellent Feedback',
        overview:
          'Your feedback — whether through a survey, the LabOS Feedback button, or another PLAA channel — went above and beyond. The insights you provided helped identify new issues or drive real improvements to the Alignment Asset program.',
        networkBenefits:
          'Rewards feedback that identifies meaningful issues or improvement opportunities, not just completed forms.',
        rules: [
          'Your feedback created meaningful impact, as determined by the PLAA working group',
          'The PLAA working group sent you an email noting that your feedback made you eligible for these extra points',
        ],
      },
    },
    {
      id: 'complete-a-survey',
      category: 'Projects',
      activity: 'Complete a Survey',
      networkValue: `Complete a survey distributed by PLAA — whether from a PL Network member or PLAA itself — to help gather useful data`,
      points: '50',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Complete a Survey',
        overview:
          'Giving good feedback is one way we can help PL Network members improve their products, organization, research or mission. It might feel like a small thing, but data is valuable. This also includes surveys distributed directly by PLAA, which you can find in emails we send on an ad hoc basis.',
        networkBenefits:
          'Helps member organizations gather useful data from outside their own teams, and gives PLAA a reliable feedback signal for improving the program, products, and participant experience.',
        rules: [
          'You completed a survey distributed by PLAA — either from a PL Network member or from the PLAA program itself',
          'If completing a PL Network member survey, you are not a member of the organization that submitted it for distribution',
          `Surveys must be completed before the end of the month in which they're sent`,
          'Bot or Spam responses may result in the forfeiture of points',
        ],
      },
    },
    {
      id: 'provide-product-testing-feedback',
      category: 'Projects',
      activity: 'Provide Product Testing + Feedback',
      networkValue:
        'Test an approved product, tool, or workflow on a real task and share meaningful, actionable feedback',
      points: '100',
      frequency: 'Repeatable',
      verificationType: 'Manual Review',
      cta: 'confirm',
      popupContent: {
        title: 'Provide Product Testing + Feedback',
        overview: `Test an approved product, tool, workflow, or process on a real work task and provide meaningful, actionable feedback on the experience.\n\nCurrent eligible requests for product testing:\n\n[**Impulse AI**](https://www.impulselabs.ai/) — Use Impulse to train a prediction model, then share your feedback in the [Impulse feedback form](https://forms.gle/jDy3gXjSGidcToHeA). Sign-up is free. You can test it in either of two ways:\n• Upload a dataset to Impulse and ask it to train a model.\n• Copy the prompt from the Impulse homepage into Claude Code or Codex to connect Impulse, then ask your agent to download a public dataset and train a model with it.\n\nSomething to try: ask your agent to find a question on Kalshi that public data can answer, such as TSA flight numbers, and build a model that predicts the answer.\n\nCollect 100 points for completing the test and the form, once per member. Feedback is eligible through Sunday, January 31, 2027.`,
        networkBenefits:
          'Helps teams improve shared products and workflows through real-world use, identifying friction, missing capabilities, and opportunities to improve the user experience.',
        rules: [
          'Participate in an eligible product-testing request and complete the defined task',
          'On the designated feedback form/feature, describe what you tried, what happened, and provide at least one actionable observation',
          'Feedback may identify friction, bugs, missing capabilities, suggested UX/UI improvements, or something that worked well and should be retained',
          'Feedback must be meaningful and specific enough for the product owner to act on',
          'Attendance, account creation, routine use, demos, logins, praise alone, or general reactions do not qualify',
        ],
      },
    },
    {
      id: 'bring-new-members',
      category: 'Projects',
      isSunset: true,
      activity: 'Refer New Alignment Asset Participants',
      networkValue: 'Help grow the Alignment Asset program by referring new participants',
      points: '200',
      frequency: 'Repeatable',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Refer New Alignment Asset Participants',
        overview: `Refer eligible participants to join the Alignment Asset program. Reach out to plaa-wg@plrs.xyz with the person you wish to invite's name and email. The working group will review and share referral instructions with you and the person you referred. This is how we grow the Alignment Asset program and the PL Network at-large.`,
        networkBenefits:
          'Supports responsible growth of the Alignment Asset participant base through trusted referrals.',
        rules: [
          'The person must complete any eligibility form (if not already eligible) The person you refer must complete all required onboarding tasks with Surus and the PLAA to qualify',
          'The person must also complete at least one activity in the first 60 days after onboarding',
        ],
        links: [{ text: 'plaa-wg@plrs.xyz', url: 'mailto:plaa-wg@plrs.xyz' }],
      },
    },
    {
      id: 'rank-supportive-members',
      category: 'Brand',
      isSunset: true,
      activity: 'Top the Leaderboard',
      networkValue: 'Collect bonus points by finishing in the top 5 on the leaderboard in any snapshot period',
      points: '100',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Top the Leaderboard',
        overview: `Finishing in the top five on the leaderboard isn't just a personal flex, it's a symbol of dedication to the PL Network and your efforts to make the network stronger.`,
        networkBenefits:
          'Creates an additional visible incentive for sustained contribution during each snapshot period.',
        rules: [
          'At the close of each snapshot period, the top 5 users with the highest verified point totals receive the bonus',
          'Points are awarded only after all activity for the snapshot has been reviewed, finalized, and closed',
        ],
      },
    },
    {
      id: 'give-network-kudos',
      category: 'People/Talent',
      activity: 'Give a Network Kudos',
      networkValue: 'Give out 10–100 points! You decide who deserves the Kudos…',
      points: '0',
      frequency: 'Repeatable',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Give a Network Kudos',
        overview:
          'Give Kudos to recognize another network member for a helpful, meaningful, or positive contribution. Giving Kudos does not allow you to collect points, but the recipient may receive between 10 and 100 points based on the level of recognition awarded.',
        networkBenefits:
          'Encourages peer recognition and helps surface valuable contributions that may not be captured through other activities.',
        rules: [
          'Kudos must be given through the official network Kudos feature.',
          'You cannot award Kudos to yourself.',
          'Kudos may be reviewed or removed if they appear duplicated, coordinated, or otherwise misused.',
        ],
        links: [{ text: 'Kudos feature', url: '/alignment-asset/kudos' }],
      },
    },

    // ─── Recurring ────────────────────────────────────────────────────────────
    {
      id: 'list-your-deal-on-labos',
      category: 'Projects',
      activity: 'List Your Deal on LabOS',
      networkValue: `List your organization's recurring deal on LabOS, and collect 500 points once three other members use it`,
      points: '500',
      frequency: 'Recurring',
      verificationType: 'Auto',
      cta: 'submit',
      popupContent: {
        title: 'List Your Deal on LabOS',
        overview:
          'List a deal on a recurring product or service from your PL network team or company on LabOS Deals. Once three other members mark your deal as used, you collect 500 points.',
        networkBenefits: `Gives PL-funded teams discounts on the tools and expertise they need, and puts members' organizations in front of founders across the network.`,
        rules: [
          `Submit the deal on LabOS Deals using **List Your Product** on behalf of your network team. Individual or freelance offers don't qualify.`,
          `The deal must be for a recurring product or service that gives other members a real benefit, such as a software subscription, consulting, audits or advisory work. It must be an exclusive, ongoing offer that isn't publicly available, not a one-time, limited-time or event offer.`,
          'It must be worth $100 or more on an annual basis or include at least one month free. It must be open to all PL-network teams, with simple redemption through a code or link.',
          `Legal services, capital raising or fundraising services, and broker-dealer services don't qualify.`,
          'The PL team reviews each deal before it goes live. Only approved deals qualify.',
          `You collect 500 points, once per deal, after three other members click **Mark as Using** on your live deal. Any LabOS member counts, whether or not they take part in PLAA. A click that is later undone doesn't count.`,
        ],
        ctaLink: '/deals',
        links: [{ text: 'LabOS Deals', url: '/deals' }],
        disclaimer: `Deals are offered by listing teams, not Protocol Labs, and approval isn't an endorsement. Points have no cash value and aren't an investment. Protocol Labs may change or end this activity, remove deals or adjust points at any time.`,
      },
    },
    {
      id: 'share-project-update',
      category: 'Projects',
      activity: 'Share a Project Update with the Network',
      networkValue: `Share your project's impact on the PL Network and opportunities for collaboration in a LabOS Forum post`,
      points: '500',
      frequency: 'Recurring',
      verificationType: 'Manual Review',
      cta: 'confirm',
      popupContent: {
        title: 'Share a Project Update with the Network',
        overview: `Post an update about your project in the LabOS Forum. Share how it's contributing to the PL Network, opportunities for others to get involved, and any areas where collaboration or support would be valuable (no fundraising requests).`,
        networkBenefits:
          'Shows members what their peers are building and where they can help, so updates lead to intros, hires and collaboration.',
        rules: [
          `Write an original LabOS Forum post of at least 100 words. Replies don't count.`,
          'Say how your project helps the network, and include at least one specific opportunity to connect or non-capital ask, such as hiring, partners, intros, feedback or expertise. Asking for candidate referrals counts if you link to the job posting.',
          `Keep it specific and actionable. Reposted press releases and pure promotion don't qualify.`,
          `Don't include fundraising, investment or token-sale asks.`,
          `Share only information that's already public. Nothing confidential or non-public belongs in the post.`,
          'One award per person per snapshot month. The PLAA Working Group reviews each post before points are awarded.',
        ],
        links: [{ text: 'LabOS Forum', url: '/forum?cid=0' }],
      },
    },
    {
      id: 'build-migration-guide',
      category: 'Projects',
      activity: 'Build a Migration Guide',
      networkValue: 'Write a guide or script that helps people move from an outside tool to a network product.',
      points: '250',
      frequency: 'Recurring',
      verificationType: 'Manual Review',
      cta: 'confirm',
      popupContent: {
        title: 'Build a Migration Guide',
        overview:
          'Write a migration guide or script that helps people switch from a tool outside the network to a network product. For example, a guide for moving from a legacy BI tool to a tool like Artio, which was developed by a network team.',
        networkBenefits: 'Network products become easier to adopt when switching costs drop, so adoption compounds.',
        rules: [
          'Pick a network product and a common outside tool people migrate from.',
          'Write a step-by-step guide or script that walks a user through the full move. A script must come with written documentation.',
          'Publish it in the PLaybook guides section and submit it with Confirm.',
          'Collect 250 points once your guide is published and accepted. Only the first accepted guide for each tool and product pair collects points.',
          'Each participant can collect points for one guide per month.',
        ],
        links: [
          { text: 'PLaybook guides', url: '/apps/cmuqgrc1j043ov34fw48iu5ou/guides' },
          { text: 'Artio', url: 'https://www.artio.so/' },
        ],
      },
    },
    {
      id: 'host-x-space',
      category: 'Brand',
      activity: 'Host or Co-Host an X Space',
      networkValue: `Increase the PL Network's visibility by hosting an X Space related to the PL Network`,
      points: '500',
      frequency: 'Recurring',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Host or Co-Host an X Space',
        overview:
          'Host or co-host an approved X Space that highlights innovation, collaboration, or thought leadership across the network.',
        networkBenefits: 'Brings more external visibility to PL Network projects, ideas, and contributors.',
        rules: [
          'Proposals must be submitted and approved before scheduling',
          'X Space must be hosted on the official PL X account to ensure metrics can be verified',
          'At least 50 people must attend the X Space',
        ],
      },
    },
    {
      id: 'refer-team-member',
      category: 'People/Talent',
      activity: 'Refer a Potential Team Member to a PL Network Org',
      networkValue:
        'Grow the network by referring someone you know for an open position at a PL Network company or org',
      points: '100',
      frequency: 'Recurring',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Refer a Potential Team Member to a PL Network Org',
        overview:
          'Refer exceptional talent to the Protocol Labs network by submitting candidates through the designated form. Check out the PL Network Job Board to see open roles: /jobs.',
        networkBenefits: 'Expands the candidate pipeline for open roles across network companies and organizations.',
        rules: [
          'The referral must be for an open role at a PL Network Member organization or company',
          'The org can only be your own organzation or company, if you are not a member of the executive or founding team',
          'The referral must at least pass the screening interview stage',
        ],
        links: [{ text: '/jobs', url: '/jobs' }],
      },
    },
    {
      id: 'propose-incentivized-activity',
      category: 'Programs',
      activity: 'Propose a New Activity for the PLAA',
      networkValue: 'Design an activity for PLAA that will get participants to contribute to the network',
      points: '250',
      frequency: 'Recurring',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Propose a New Activity for the PLAA',
        overview: 'Propose a new Alignment Asset activity that solves a clear network challenge or unmet need.',
        networkBenefits:
          'Sources activity ideas directly from participants and validates whether they create real engagement.',
        rules: [
          'The activity must be reviewed and approved by the PLAA working group',
          'At least five participants (other than you) must complete the activity',
        ],
      },
    },
    {
      id: 'help-organize-event',
      category: 'Programs',
      activity: 'Host an Event',
      networkValue: 'Host or co-host an event that delivers real value to the PL community',
      points: '1000',
      frequency: 'Recurring',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Host an Event',
        overview: `Host or co-host a curated event for Protocol Labs participants on topics relating to one of PL's focus areas or general innovation and entrepreneurship like company formation, GTM, hiring, etc. Events must be designed with intent, run independently without PL directly paying for your time or labor, and focused on delivering real value to the broader PL community.`,
        networkBenefits:
          'Encourages member-led events that deliver practical value without relying only on central sponsorship.',
        rules: [
          'Create and publish the event in Luma, and include it on a live calendar or listing people can find.',
          'Add events@plrs.xyz as an Event Manager in Luma so registration and attendance data can be accessed.',
          'Submit the event to the PL events directory at https://irl.plnetwork.io/events/.',
          'Your profile must be clearly listed under the Host section of the event.',
          'At least 10 people not associated with your organization or company must attend.',
          'If the PL Infra Events AI App identifies you as a host, you automatically meet these requirements.',
          'Private event? Skip the public listing and directory, and send the invite to plaa-wg@plrs.xyz showing you as host.',
        ],
        links: [
          { text: 'events@plrs.xyz', url: 'mailto:events@plrs.xyz' },
          { text: 'plaa-wg@plrs.xyz', url: 'mailto:plaa-wg@plrs.xyz' },
          { text: 'https://irl.plnetwork.io/events/', url: 'https://irl.plnetwork.io/events/' },
          { text: 'PL Infra Events AI App', url: '/pl-infra/ai-apps/cmsg2psgb031pnq4g7nls6q81' },
        ],
      },
    },
    {
      id: 'speak-at-event',
      category: 'Programs',
      activity: 'Speak at an Event',
      networkValue: 'Give a talk or join a panel at a live event where you represent a PL network project',
      points: '500',
      frequency: 'Recurring',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Speak at an Event',
        overview:
          'Give a talk or join a panel at a live event where you represent a PL network project or a PL entity. This can be a PL-sponsored event or an outside conference.',
        networkBenefits:
          'Makes the network more visible at events inside and outside PL, and recognizes members who represent their projects or the network at-large in public.',
        rules: [
          `Give a talk or join a panel at a live event where you represent a PL network project or a PL entity. The event doesn't need to be PL-sponsored.`,
          'If the PL Infra Events AI App identifies you as a speaker or panelist, you automatically qualify. Otherwise, submit a link to the event page or published schedule that lists you as a speaker or panelist.',
          'One award per person per snapshot month, however many talks you give.',
          `You can't collect points for speaking at an event you also host or co-host. Collect points for that event through Host an Event instead.`,
          'The PLAA Working Group reviews each submitted link before points are awarded.',
          `Submit your link after the event, within 30 days of the event date. Links submitted before the event takes place aren't accepted. Points count toward the snapshot that's open when you submit.`,
        ],
        links: [
          { text: 'PL Infra Events AI App', url: '/pl-infra/ai-apps/cmsg2psgb031pnq4g7nls6q81' },
          { text: 'Host an Event', url: '/alignment-asset/activities#help-organize-event' },
        ],
      },
    },
    {
      id: 'build-ai-app-for-the-network',
      category: 'Network Tooling',
      activity: 'Build an AI App for the Network',
      networkValue: `Build an AI app that's useful to the PL network`,
      points: '1000',
      frequency: 'Recurring',
      verificationType: 'Manual Review',
      cta: 'confirm',
      popupContent: {
        title: 'Build an AI App for the Network',
        overview:
          'Build a functional AI application that gives practical value to people across the PL network, then share it through LabOS AI Apps (Infra-only) or the LabOS Forum.',
        networkBenefits:
          'Adds useful AI tooling across the network, encourages adoption of LabOS infrastructure, and helps members find tools built by their peers.',
        rules: [
          'The app must work and be useful to the broader PL network, not just your own workflow.',
          'Submit through one path:\n**PL Infra members:** deploy through LabOS via /pl-infra/ai-apps.\n**Anyone:** share it in a LabOS Forum post with an impact statement: who benefits, what problem it solves, and why it matters beyond your own work.',
          `The app must be free for a typical network member's monthly use. You can charge heavy users to cover your own token costs.`,
          'The PLAA Working Group reviews forum submissions for network impact before points are awarded.',
          `GitHub is optional here, but you'll need it to collect points for later feature updates through Update an AI App.`,
        ],
        links: [
          { text: '/pl-infra/ai-apps', url: '/pl-infra/ai-apps' },
          { text: 'LabOS Forum', url: '/forum?cid=0' },
          { text: 'Update an AI App', url: '/alignment-asset/activities#update-ai-app' },
        ],
      },
    },
    {
      id: 'update-ai-app',
      category: 'Network Tooling',
      activity: 'Update an AI App',
      networkValue: 'Ship a significant new feature to an AI app you built',
      points: '500',
      frequency: 'Recurring',
      verificationType: 'Manual Review',
      cta: 'confirm',
      popupContent: {
        title: 'Update an AI App',
        overview:
          'Ship a significant new feature to an AI app you built that introduces new capabilities for end users.',
        networkBenefits:
          'Keeps useful network AI tools improving after launch, so apps get better for the people who rely on them.',
        rules: [
          `Connect GitHub to your LabOS profile and install the read-only PLAA Repo Monitor on your app's repository.`,
          `The update must add a significant, user-facing feature that lets people do something new or meaningfully expands what they can already do. Bug fixes, typos, docs, content additions, refactors, and minor tweaks don't count.`,
          `The update must be merged into the "main" branch on GitHub. Open pull requests and changes that only appear in a deployed app don't count.`,
          'One award per app per snapshot month, based on the month the update is merged.',
          'The PLAA Working Group reviews each update before points are awarded.',
          'If you are launching a new app, complete Build an AI App for the Network first.',
        ],
        links: [
          { text: 'PLAA Repo Monitor', url: 'https://github.com/apps/plaa-repo-monitor' },
          { text: 'Build an AI App for the Network', url: '/alignment-asset/activities#build-ai-app-for-the-network' },
        ],
      },
    },
    {
      id: 'contribute-reusable-prompt-or-skill',
      category: 'Network Tooling',
      activity: 'Contribute a Reusable Prompt or Skill',
      networkValue: 'Contribute a reusable prompt, AI resource, or skill to the PLaybook',
      points: '350',
      frequency: 'Recurring',
      verificationType: 'Manual Review',
      cta: 'confirm',
      popupContent: {
        title: 'Contribute a Reusable Prompt or Skill',
        overview:
          'Contribute a reusable resource, prompt or AI skill to the PLaybook. Receive 100 points for an approved resource or prompt and also 250 points for an approved skill, up to 350 points total.',
        networkBenefits:
          'Builds a library of useful, reusable AI resources while encouraging members to share proven knowledge resources, workflows and tools with the broader network.',
        rules: [
          '100 points are awarded for an approved reusable resource or prompt; 250 points are awarded for an approved skill (up to 350 points total)',
          'Available to all current PLAA participants',
          'Submit up to one prompt or AI-related resource and one AI skill',
          'Contributions must be publication-verified, useful, reproducible, safe, and non-duplicative',
        ],
        links: [{ text: 'PLaybook', url: '/apps/cmuqgrc1j043ov34fw48iu5ou' }],
      },
    },

    // ─── One-Time ─────────────────────────────────────────────────────────────
    {
      id: 'connect-labos-to-your-ai',
      category: 'Network Tooling',
      activity: 'Connect LabOS to Your AI',
      networkValue: 'Connect LabOS to Claude, Codex or any MCP client',
      points: '50',
      frequency: 'One-Time',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Connect LabOS to Your AI',
        overview:
          'Connect LabOS to Claude, Codex or any other MCP client so you can use LabOS from your AI sessions. Once connected, you can search members, teams, projects and events, get summaries of network news and forum posts, post team updates, and go through feedback on your AI Apps.',
        networkBenefits: `Makes it easier for members to find and use the network's people, projects, and tools from where they already work.`,
        rules: [
          'Add LabOS as a connection in your MCP client using the steps on the MCP connections page.',
          'Sign in to LabOS and approve the connection.',
          'One award per person, collected once.',
        ],
        links: [{ text: 'MCP connections page', url: '/settings/mcp' }],
      },
    },
    {
      id: 'update-directory-profile',
      category: 'Network Tooling',
      activity: 'Update Your PL Directory Profile',
      networkValue:
        'Bring your PL Network profile up to date so members can find you, reach you, and see what you work on',
      points: '250',
      frequency: 'One-Time',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Update Your PL Directory Profile',
        overview:
          'Update your PL Directory profile so other members can see what you work on and how to reach you. This activity has restarted with new requirements, so everyone can collect points for it, including members who completed the previous version.\n\nOpen your profile in the Directory and complete each section: Contact Details, Your CV, Project Contributions, and Office Hours.',
        networkBenefits:
          'Makes members easier to find and contact, shows the projects people have contributed to, and gives the network better context for introductions, hiring, and collaboration.',
        rules: [
          'Your profile must include your name, email, role, LinkedIn, and Telegram',
          'In Contact Details, turn on **Show contact details to PL network members** (contact details are never displayed publicly)',
          'Upload your CV in the **Your CV** section (PDF, up to 5MB)',
          'List at least one **Project Contribution** with the project name, your role, and a short summary of your impact',
          'Set up office hours and have a live office hours link',
          'Optional but encouraged: add your **GitHub** handle in Contact Details. It is not required for this activity, but it helps verify other activities that use GitHub',
        ],
      },
    },
    {
      id: 'share-compensation-data',
      category: 'People/Talent',
      activity: 'Share Compensation Data',
      networkValue: 'Share your compensation data with our talent team',
      points: '50',
      frequency: 'One-Time',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Share Compensation Data',
        overview:
          'Share your compensation data to support network-wide compensation transparency, benchmarking, and pay-equity insights. Submit your information securely using the designated form. All information will be anonymized.',
        networkBenefits:
          'Improves compensation benchmarking and pay-equity insight while keeping submitted information anonymized.',
        rules: [
          'You must complete the submission form',
          'You may only submit compensation data up to 2 times per year for points',
        ],
      },
    },
    {
      id: 'share-your-contacts',
      category: 'People/Talent',
      activity: 'Share Your Contacts with the Network',
      networkValue: 'Help PL Capital find warm paths to relevant connections through your professional network',
      points: '50',
      frequency: 'One-Time',
      verificationType: 'Submission',
      cta: 'submit',
      popupContent: {
        title: 'Share Your Contacts with the Network',
        overview:
          "Help the PL Capital team find warm paths to relevant connections through your professional network. Use the Fundraising Command Center (access opening to all users soon) to submit your LinkedIn connections securely, then review the matches it finds and decide which, if any, you're comfortable introducing.",
        networkBenefits:
          'Replaces cold outreach with warm relationship paths that members have checked themselves, gathered through a private, controlled process.',
        rules: [
          'Download your LinkedIn connections export before November 30, 2026. LinkedIn is changing how members download their data after that date.',
          'Submit your connections only through the Fundraising Command Center, which is coming soon to all members.',
          'Review and label the matches the app returns by the stated deadline. You can decline any match or introduction.',
          "Don't share message history or sensitive personal information.",
          "Points are awarded once, for completing the mapping task. Introductions, meetings, investment interest and capital raised don't collect points, here or under **Make a Network Introduction**.",
          "Don't pitch, advise or negotiate. Send any investment questions to the PL Capital team.",
        ],
        ctaLink: '/pl-infra/ai-apps/cmue66zhd021hvu4fyhn7y29b/contribute',
        links: [
          { text: 'Fundraising Command Center', url: '/pl-infra/ai-apps/cmue66zhd021hvu4fyhn7y29b/contribute' },
          { text: 'Make a Network Introduction', url: '/alignment-asset/activities#network-introduction' },
        ],
        disclaimer:
          'By submitting, I confirm I am performing administrative mapping and am not a broker, solicitor, or agent; I will not pitch, advise, or negotiate; I will immediately direct all investment inquiries to PL Capital; and points are for task completion, not performance or outcomes.',
      },
    },
    {
      id: 'subscribe-pl-newsletter',
      category: 'Brand',
      activity: 'Subscribe to PL Newsletter',
      networkValue: 'Subscribe to receive PL Network updates',
      points: '50',
      frequency: 'One-Time',
      verificationType: 'Auto',
      cta: 'confirm',
      popupContent: {
        title: 'Subscribe to PL Newsletter',
        overview:
          'Subscribe to the PL Newsletter to receive network news, opportunities, events, and other important updates directly in your inbox.',
        networkBenefits: 'Keeps more members informed and connected to opportunities across the PL Network.',
        rules: [
          'Turn on the Subscribe to PL Newsletter toggle in Directory via /settings/email',
          'The toggle must remain enabled when the subscription is verified',
          'Points are awarded after Marketing confirms the subscription',
          'This activity may only be completed once',
        ],
        links: [{ text: '/settings/email', url: '/settings/email' }],
      },
    },
  ],
};
