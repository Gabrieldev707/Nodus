import type { Blueprint } from './library.js'

/** Ten additive structures built entirely from existing Recipes. No automation is implied. */
export const targetedFlowDefinitions: readonly { id: string; name: string; category: string; color: Blueprint['color']; description: string; steps: readonly { recipeId: string; title: string }[] }[] = [
  {
    "id": "flow_product_discovery",
    "name": "Idea → Product Discovery",
    "category": "Product",
    "color": "BLUE",
    "description": "Clarify an idea through manually collected evidence, audience needs, scope and an MVP decision.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Idea"
      },
      {
        "recipeId": "requirements",
        "title": "Target audience"
      },
      {
        "recipeId": "requirements",
        "title": "Problem"
      },
      {
        "recipeId": "research",
        "title": "Collect market sources manually"
      },
      {
        "recipeId": "requirements",
        "title": "Competitors"
      },
      {
        "recipeId": "requirements",
        "title": "User pain points"
      },
      {
        "recipeId": "requirements",
        "title": "Opportunities"
      },
      {
        "recipeId": "requirements",
        "title": "Requirements and features"
      },
      {
        "recipeId": "requirements",
        "title": "MVP definition"
      },
      {
        "recipeId": "requirements",
        "title": "Next steps"
      }
    ]
  },
  {
    "id": "flow_web_app",
    "name": "Idea → Web App",
    "category": "Build",
    "color": "GREEN",
    "description": "Plan a web app with explicit requirements, references, UX, architecture, validation and deployment readiness; deployment remains manual.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "App idea"
      },
      {
        "recipeId": "requirements",
        "title": "App requirements"
      },
      {
        "recipeId": "research",
        "title": "Reference research with explicit Sources"
      },
      {
        "recipeId": "discussion",
        "title": "UX decisions"
      },
      {
        "recipeId": "architecture",
        "title": "App architecture"
      },
      {
        "recipeId": "requirements",
        "title": "Implementation plan"
      },
      {
        "recipeId": "execution",
        "title": "Implement with a Canvas agent"
      },
      {
        "recipeId": "validation",
        "title": "Validate acceptance criteria"
      },
      {
        "recipeId": "review",
        "title": "Deployment readiness review"
      }
    ]
  },
  {
    "id": "flow_feature_delivery",
    "name": "Feature Delivery",
    "category": "Build",
    "color": "GREEN",
    "description": "Inspect project context, plan a feature, explicitly review its Handoff, execute only after approval, validate and review the Result.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Feature objective"
      },
      {
        "recipeId": "files",
        "title": "Project context"
      },
      {
        "recipeId": "files",
        "title": "Relevant files"
      },
      {
        "recipeId": "requirements",
        "title": "Feature implementation plan"
      },
      {
        "recipeId": "requirements",
        "title": "Prepare and review Handoff"
      },
      {
        "recipeId": "execution",
        "title": "Approve then execute feature"
      },
      {
        "recipeId": "validation",
        "title": "Feature validation"
      },
      {
        "recipeId": "validation",
        "title": "Review feature Result"
      },
      {
        "recipeId": "discussion",
        "title": "Next iteration"
      }
    ]
  },
  {
    "id": "flow_bug_fix",
    "name": "Bug Fix",
    "category": "Investigate",
    "color": "AMBER",
    "description": "Reproduce a reported bug, collect evidence, test a diagnosis, approve a focused fix and verify regressions.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Bug report"
      },
      {
        "recipeId": "requirements",
        "title": "Reproduction steps"
      },
      {
        "recipeId": "files",
        "title": "Evidence and logs"
      },
      {
        "recipeId": "discussion",
        "title": "Competing hypotheses"
      },
      {
        "recipeId": "requirements",
        "title": "Diagnosis"
      },
      {
        "recipeId": "requirements",
        "title": "Fix plan"
      },
      {
        "recipeId": "execution",
        "title": "Approve and execute fix"
      },
      {
        "recipeId": "validation",
        "title": "Regression test evidence"
      },
      {
        "recipeId": "review",
        "title": "Bug fix Result"
      }
    ]
  },
  {
    "id": "flow_ui_polish",
    "name": "UI Polish",
    "category": "Design",
    "color": "PURPLE",
    "description": "Refine a bounded surface through visual evidence, alignment, spacing, hierarchy and controls, then compare themes and before/after results.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Target surface"
      },
      {
        "recipeId": "files",
        "title": "Visual audit evidence"
      },
      {
        "recipeId": "requirements",
        "title": "Alignment corrections"
      },
      {
        "recipeId": "requirements",
        "title": "Spacing corrections"
      },
      {
        "recipeId": "requirements",
        "title": "Visual hierarchy"
      },
      {
        "recipeId": "requirements",
        "title": "Controls and interactions"
      },
      {
        "recipeId": "validation",
        "title": "Themes and responsive validation"
      },
      {
        "recipeId": "review",
        "title": "Before and after review"
      }
    ]
  },
  {
    "id": "flow_deep_research",
    "name": "Deep Research",
    "category": "Research",
    "color": "BLUE",
    "description": "A manual-source-first research structure: question, collection, evidence, contradictions and synthesis. No autonomous search engine is implied.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Research question"
      },
      {
        "recipeId": "requirements",
        "title": "Research plan"
      },
      {
        "recipeId": "research",
        "title": "Collect search results and Sources manually"
      },
      {
        "recipeId": "requirements",
        "title": "Traceable evidence"
      },
      {
        "recipeId": "discussion",
        "title": "Contradictions and gaps"
      },
      {
        "recipeId": "requirements",
        "title": "Research synthesis"
      },
      {
        "recipeId": "review",
        "title": "Evidence-based recommendation"
      }
    ]
  },
  {
    "id": "flow_competitor_analysis",
    "name": "Competitor Analysis Flow",
    "category": "Research",
    "color": "BLUE",
    "description": "Compare competitors using explicit evidence, features, positioning, tradeoffs and opportunities; collection remains manual.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Market and product"
      },
      {
        "recipeId": "requirements",
        "title": "Identify competitors manually"
      },
      {
        "recipeId": "research",
        "title": "Collect competitor Sources"
      },
      {
        "recipeId": "requirements",
        "title": "Feature comparison"
      },
      {
        "recipeId": "requirements",
        "title": "Positioning"
      },
      {
        "recipeId": "requirements",
        "title": "Strengths and weaknesses"
      },
      {
        "recipeId": "requirements",
        "title": "Competitive opportunities"
      },
      {
        "recipeId": "review",
        "title": "Competitor recommendation"
      }
    ]
  },
  {
    "id": "flow_conversation_execution",
    "name": "Conversation → Handoff → Execution",
    "category": "Build",
    "color": "GREEN",
    "description": "Continue the real Nodus loop with selected context, reviewed Handoff, deliberate permission and execution, Result and further Conversation.",
    "steps": [
      {
        "recipeId": "discussion",
        "title": "Conversation"
      },
      {
        "recipeId": "files",
        "title": "Select context explicitly"
      },
      {
        "recipeId": "requirements",
        "title": "Prepare Handoff"
      },
      {
        "recipeId": "discussion",
        "title": "Review Handoff"
      },
      {
        "recipeId": "requirements",
        "title": "Check permission before Run"
      },
      {
        "recipeId": "execution",
        "title": "Choose executor and approve Run"
      },
      {
        "recipeId": "validation",
        "title": "Inspect execution Result"
      },
      {
        "recipeId": "discussion",
        "title": "Continue Conversation"
      }
    ]
  },
  {
    "id": "flow_builder_guided_plan",
    "name": "Start Builder → Guided Plan",
    "category": "Product",
    "color": "BLUE",
    "description": "Document the current deterministic Builder process: goal, questions, context, optional manual Sources, choice, preview and deliberate Apply.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Builder goal"
      },
      {
        "recipeId": "discussion",
        "title": "Guided questions"
      },
      {
        "recipeId": "requirements",
        "title": "Builder context"
      },
      {
        "recipeId": "research",
        "title": "Optional Sources collected manually"
      },
      {
        "recipeId": "requirements",
        "title": "Choose Blueprint or flow"
      },
      {
        "recipeId": "requirements",
        "title": "Review Builder preview"
      },
      {
        "recipeId": "requirements",
        "title": "Apply explicitly in Start Builder"
      },
      {
        "recipeId": "discussion",
        "title": "Continue in Canvas"
      }
    ]
  },
  {
    "id": "flow_project_intake",
    "name": "Project Intake",
    "category": "Investigate",
    "color": "AMBER",
    "description": "Inspect an opened project with Files and explicit documents, record stack and risks, choose a Path and begin Conversation; no automatic codebase analysis is claimed.",
    "steps": [
      {
        "recipeId": "requirements",
        "title": "Open project goal"
      },
      {
        "recipeId": "files",
        "title": "Inspect project structure"
      },
      {
        "recipeId": "requirements",
        "title": "Identify stack from evidence"
      },
      {
        "recipeId": "files",
        "title": "Inspect key files"
      },
      {
        "recipeId": "files",
        "title": "Read existing documentation"
      },
      {
        "recipeId": "discussion",
        "title": "Risks and open questions"
      },
      {
        "recipeId": "requirements",
        "title": "Initial project Notes"
      },
      {
        "recipeId": "requirements",
        "title": "Choose recommended Path"
      },
      {
        "recipeId": "discussion",
        "title": "Start project Conversation"
      }
    ]
  }
]
