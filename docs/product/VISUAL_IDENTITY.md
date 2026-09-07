# Nodus Visual Identity — FROZEN

This project-specific requirement is authoritative alongside `MASTER_SPEC.md`. It refines presentation only and does not change architecture, security, isolation, context, or autonomy principles.

## Direction

Nodus is a quiet professional engineering tool: modern IDE plus spatial canvas plus native desktop application. It must not resemble an administrative SaaS dashboard or a generic AI product. The Canvas is the visual protagonist; personality comes from spatial relationships, typography, SVG iconography, semantic connections, and restrained motion.

Only two themes exist: `Pure Light` and `Pure Dark`.

### Pure Light

| Token | Value |
| --- | --- |
| Background / Canvas / Surface | `#FFFFFF` |
| Secondary surface | `#F7F7F7` |
| Border | `#E5E5E5` |
| Strong border | `#CBCBCB` |
| Primary text | `#111111` |
| Secondary text | `#666666` |
| Muted text | `#999999` |
| Hover | `#F3F3F3` |
| Selected | `#ECECEC` |

### Pure Dark

| Token | Value |
| --- | --- |
| Background / Canvas | `#090909` |
| Surface | `#111111` |
| Secondary surface | `#171717` |
| Border | `#292929` |
| Strong border | `#3A3A3A` |
| Primary text | `#F5F5F5` |
| Secondary text | `#A0A0A0` |
| Muted text | `#686868` |
| Hover | `#181818` |
| Selected | `#222222` |

No blue/navy cast, purple, AI gradients, glassmorphism, or decorative provider/node color coding is allowed. Color is reserved primarily for operational meaning: running green, waiting amber, blocked orange, failed red, and idle neutral.

## Structure and interaction

- Canvas must read immediately as a workspace, not a dashboard grid.
- Use generous negative space and clean hierarchy.
- Sidebar starts expanded with consistent SVG icons plus labels and must support a future compact icon-only mode.
- Prefer one consistent icon family such as Lucide; use custom SVG only when necessary.
- Nodes are compact and legible. Secondary controls appear when selected or contextually required.
- Connections communicate direction and state. Handoff/result may use a restrained 150–300 ms pulse along the connection.
- Avoid decorative or continuous animation; respect reduced motion.
- UI typography is a neutral sans-serif such as Inter or Geist; terminal/code/IDs use an appropriate mono such as JetBrains Mono.
- Avoid excessive bold weights.
- Do not use emojis, mascots, AI characters, generic illustrations, or generic “Welcome” screens.
- Empty states are quiet and functional: state what is empty and expose the next action.

## Gate application

Apply these rules naturally to new components. Gate 6 Canvas treats this document as an acceptance criterion. Existing healthy non-Canvas code is not refactored solely for visual reasons. Functional UI does not by itself establish final visual completion; the final polish pass remains explicitly pending until verified with rendered evidence.

