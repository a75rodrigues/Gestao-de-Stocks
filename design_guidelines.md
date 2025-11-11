# Design Guidelines for React TypeScript Web Application

## Design Approach

Since you have existing React TSX code, these guidelines will serve as a framework for consistency if you need to extend or modify the application.

**Approach**: Maintain consistency with your existing codebase while following modern React best practices.

## Core Design Elements

### Typography
- **Primary Font**: Inter or system font stack via Google Fonts
- **Headings**: font-bold, text-4xl (h1), text-3xl (h2), text-2xl (h3)
- **Body**: text-base, font-normal, leading-relaxed
- **UI Elements**: text-sm for labels, text-xs for captions

### Layout System
- **Spacing Units**: Use Tailwind units of 2, 4, 6, 8, 12, 16, 20, 24
- **Containers**: max-w-7xl for wide sections, max-w-4xl for content
- **Gaps**: gap-4 for compact grids, gap-6 or gap-8 for feature sections
- **Padding**: p-4 to p-8 for cards, py-12 to py-20 for sections

### Component Library

**Navigation**
- Fixed/sticky header with logo left, links right
- Mobile: hamburger menu, slide-out drawer
- Height: h-16 on mobile, h-20 on desktop

**Buttons**
- Primary: px-6 py-3, rounded-lg, font-medium
- Secondary: outlined variant with border-2
- Sizes: sm (px-4 py-2), md (px-6 py-3), lg (px-8 py-4)

**Cards**
- Border: rounded-xl, shadow-md
- Padding: p-6 standard, p-8 for featured
- Hover: subtle shadow-lg transition

**Forms**
- Input fields: px-4 py-3, rounded-lg, border focus state
- Labels: text-sm, font-medium, mb-2
- Validation: inline error messages below fields

**Data Display**
- Tables: striped rows, sticky headers for long lists
- Grids: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 for responsive layouts

### Icons
- **Library**: Heroicons via CDN (outline for UI, solid for filled states)
- **Sizes**: w-5 h-5 for inline, w-6 h-6 for buttons, w-12 h-12 for features

### Responsive Breakpoints
- Mobile-first approach
- Breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Stack multi-column layouts to single column on mobile

### Animations
- Use sparingly: subtle transitions on hover (transition-all duration-200)
- Focus states: clear outline for accessibility
- No elaborate scroll animations unless specifically needed

## Accessibility
- Semantic HTML throughout (nav, main, footer, article, section)
- ARIA labels for icon buttons
- Keyboard navigation support
- Focus visible states for all interactive elements
- Color contrast ratio of 4.5:1 minimum

## Images (if applicable)
If your app includes hero sections or marketing pages:
- **Hero Image**: Full-width, high-quality imagery (min 1920x1080)
- **Feature Images**: Consistent aspect ratio (16:9 or 4:3)
- **Placement**: Use object-cover for responsive scaling
- **Buttons on Images**: Apply backdrop-blur-sm bg-white/10 for glass effect