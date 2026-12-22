# GUI.md: Courseflow

This is the project's design language. Read it before writing or changing any UI, then follow it.
Everything here is backed by `gui/theme.css` (CSS variables mapped to Tailwind classes) and the
components in `components/ui`. Use the tokens and components; never hard-code a color, size,
radius, shadow, duration or icon.

- Full token reference: `gui/theme-contract.md`
- This theme's values: `gui/themes/courseflow.md`
- Component catalog: `gui/themes/courseflow-components.md`
- How to check your work: `gui/verification.md`
- Skills: `.agents/skills/tint-ui` (build), `tint-convert` (move existing UI onto the theme), `tint-audit` (review)

## Character: Compact and steady

Compact: dense and information-first. Tight rows, smaller controls, more on screen. Keep alignment strict so density reads as calm.
Quiet: light headings, soft borders, color used sparingly. Hierarchy comes from size and space, not weight.

## Rules

1. **Build from components.** Use `components/ui` before writing markup. Compose; don't restyle. If something is missing, build it from the same tokens and utilities (see the contract).
2. **Color by role, not by value.** `bg-background` page, `surface-card` (or `bg-card`) raised surfaces, `bg-muted` wells and inactive fills, `text-foreground` / `text-muted-foreground` text, `border-border` hairlines.
3. **One primary action per view.** `<Button>` default variant is primary (the brand color). Everything else is secondary, outline or ghost.
4. **Brand (#171717) marks selection and emphasis**: active navigation, selected rows, badges, links, chart highlights, focus rings. Don't flood large surfaces with it.
5. **Status colors carry meaning only**: success, warning, info, destructive. Destructive is for irreversible actions.
6. **Type scale only**: `text-xs` … `text-4xl`. Headings use `font-strong tracking-tight` (h1–h4 get it automatically, plus `font-display`). Labels and buttons `font-medium`. Numbers in tables and prices `tabular-nums`.
7. **Spacing scale only**: the unit is 3.5px, so `p-4` = 14px. Steps: 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12. Controls are `h-control-sm` / `h-control-md` / `h-control-lg` (26 / 34 / 42px).
8. **Shape**: `rounded-lg` controls (12px), `rounded-xl` cards and popups (20px), `rounded-md` items inside popups, `rounded-pill` badges, avatars, switches.
9. **Depth**: `shadow-ui-sm` buttons, `shadow-ui-md` cards, `shadow-ui-lg` menus, popovers and dialogs. Borders are `border-ui border-border` (stroke 1px).
10. **States come from utilities**: `interactive` (hover, press 0.97, disabled), `focus-ring` (keyboard focus), `surface-input` (fields). Every clickable thing has hover, focus-visible, active and disabled states.
11. **Motion comes from tokens**: presses 120ms, popups 170ms, toggles 150ms (snappy). Use `anim-pop`, `anim-dialog`, `anim-fade`, `anim-toggle` or `duration-(--dur-overlay) ease-overlay`. Animate transform and opacity only. Reduced motion is handled in theme.css.
12. **Icons**: `<Icon name="…" />` from `components/ui/icon` only (Phosphor (@phosphor-icons/react), weight bold). Size them with text (default 1.15em) or `size-4`.
13. **Light and dark**: both are defined. Never use `dark:` variants for color; the tokens switch with the `.dark` class on `<html>`.

## Type

Sans Allo, headings Allo, mono SF Mono.

| Class | Size | Line height |
| --- | --- | --- |
| text-xs | 10.5px | 1.45 |
| text-sm | 12.5px | 1.45 |
| text-base | 15px | 1.45 |
| text-lg | 18px | 1.3 |
| text-xl | 21.5px | 1.15 |
| text-2xl | 26px | 1.15 |
| text-3xl | 31px | 1.15 |
| text-4xl | 37.5px | 1.15 |

Weights: body 400, medium 500, headings 600. Heading tracking -0.018em.

## Components

- `accordion`: Stacked disclosure sections (FAQ, settings groups). (Accordion, AccordionItem, AccordionTrigger, AccordionContent)
- `alert`: Inline message with icon: info, success, warning, destructive, neutral. (Alert, AlertTitle, AlertDescription)
- `alert-dialog`: Blocking confirmation for destructive or irreversible actions. (AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogClose)
- `avatar`: User image with initials fallback; AvatarGroup stacks them. (Avatar, AvatarImage, AvatarFallback, AvatarGroup)
- `badge`: Small status label. Variants: default (brand), secondary, outline, success, warning, destructive, info. (Badge)
- `breadcrumb`: Location trail for nested pages. (Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbEllipsis)
- `button`: Actions. Variants: primary, secondary, outline, ghost, brand, destructive, link. Sizes sm, md, lg, icon. buttonClass() styles links as buttons. (buttonClass, Button)
- `card`: Grouped content on the card surface. Header, title, description, action, content, footer. (Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter)
- `checkbox`: Boolean or indeterminate choice. (Checkbox)
- `checkbox-group`: A set of related checkboxes with shared state. (CheckboxGroup)
- `collapsible`: Show and hide one region. (Collapsible, CollapsibleTrigger, CollapsibleContent)
- `combobox`: Searchable select for long option lists. (Combobox, ComboboxCollection, ComboboxLabel, ComboboxInput, ComboboxContent, ComboboxList, ComboboxEmpty, ComboboxItem, …)
- `context-menu`: Right-click menu for objects (rows, files, canvas items). (ContextMenu, ContextMenuSubmenu, ContextMenuTrigger, ContextMenuContent, ContextMenuSubmenuContent, ContextMenuItem, ContextMenuShortcut, ContextMenuSeparator, …)
- `dialog`: Modal for focused tasks and forms. (Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogClose)
- `field`: Label, control, description and error wired together. Wrap every form control in one. (Field, FieldLabel, FieldDescription, FieldError)
- `fieldset`: Group of related fields with a legend. (Fieldset, FieldsetLegend)
- `input`: Single-line text entry. (Input)
- `kbd`: Keyboard key cap for shortcuts. (Kbd)
- `listbox`: Always-visible list of options, single or multiple (Shift-click ranges). Not submitted with forms: use Select there. (Listbox, ListboxLabel, ListboxList, ListboxItem, ListboxGroup, ListboxGroupLabel)
- `menu`: Action menu from a trigger: items, shortcuts, checkbox and radio items, submenus. (Menu, MenuSubmenu, MenuTrigger, MenuContent, MenuSubmenuContent, MenuItem, MenuShortcut, MenuSeparator, …)
- `meter`: A measured value within a known range (storage, quota). (Meter)
- `number-field`: Numeric entry with stepper buttons and optional scrubbing. (NumberField)
- `pagination`: Page navigation for long lists and tables. (Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious, PaginationNext, PaginationEllipsis)
- `password-field`: Password input with a show/hide toggle; works inside Field. (PasswordField)
- `popover`: Floating panel anchored to a trigger for small, non-blocking tasks. (Popover, PopoverTrigger, PopoverContent, PopoverHeader, PopoverTitle, PopoverDescription, PopoverClose)
- `preview-card`: Hover card that previews a link target. (PreviewCard, PreviewCardTrigger, PreviewCardContent)
- `progress`: Task progress, determinate or indeterminate. (Progress)
- `radio-group`: One choice from a short visible list. (RadioGroup, RadioGroupItem)
- `scroll-area`: Scrollable region with themed, unobtrusive scrollbars. (ScrollArea, ScrollBar)
- `select`: One choice from a list in a popup. Wrap in SelectFilterProvider and pass SelectFilter + SelectEmpty as SelectContent header to search long lists. (Select, SelectFilterProvider, SelectLabel, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, …)
- `separator`: Hairline divider, horizontal or vertical. (Separator)
- `skeleton`: Loading placeholder in the shape of the content. (Skeleton)
- `slider`: Pick a value or range by dragging. (Slider, SliderLabel, SliderValue)
- `spinner`: Indeterminate loading indicator. (Spinner)
- `switch`: Instant on/off setting. (Switch)
- `table`: Tabular data with header, body, footer and caption. (Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption)
- `tabs`: Switch between views in place. TabsList variant segmented or underline. (Tabs, TabsList, TabsTab, TabsPanel)
- `textarea`: Multi-line text entry that grows with content. (Textarea)
- `toast`: Transient notifications. ToastProvider at the root, Toaster to render, useToast() to add. (ToastProvider, useToast, Toaster)
- `toggle`: A pressed / unpressed button (bold, pin, favorite). (Toggle)
- `toggle-group`: A set of toggles, single or multiple selection. (ToggleGroup, ToggleGroupItem)
- `toolbar`: A row of related controls with roving keyboard focus. (Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator, ToolbarLink, ToolbarInput)
- `tooltip`: Short label on hover or focus. Never put essential information only in a tooltip. (TooltipProvider, Tooltip, TooltipTrigger, TooltipContent)

## Before you finish

Run the checks in `gui/verification.md`. A change isn't done until it passes them in light and dark.

<!-- tint-settings (Tint reads this to import the theme back; font files are in gui/tint.json): {"name":"Courseflow","x":0.444,"y":0.859,"brand":"#171717","neutrals":"mono","primary":"brand","success":"#3FC273","warning":"#FBC665","danger":"#f93415","info":"#0091ff","fontSans":"allo","fontDisplay":"same","fontMono":"ui-mono","customFonts":[],"size":15,"ratio":1.2,"weightBody":400,"weightMedium":500,"weightStrong":600,"letterHeading":-0.018,"letterBody":-0.003,"leadingBody":1.45,"leadingHeading":1.15,"unit":3.5,"control":34,"radius":12,"radiusCard":20,"pill":true,"borderWidth":1,"shadow":"soft","shadowStrength":1,"ringWidth":2,"ringOffset":2,"ringOpacity":60,"hoverAmount":8,"hoverLift":false,"pressScale":0.97,"disabledOpacity":0.5,"buttonStyle":"solid","inputStyle":"outline","cardStyle":"flat","motion":"snappy","press":{"curve":"out","duration":120,"stiffness":400,"damping":26},"overlay":{"curve":"out","duration":170,"stiffness":400,"damping":26},"toggle":{"curve":"out","duration":150,"stiffness":400,"damping":26},"iconFamily":"phosphor","iconStroke":2,"iconWeight":"bold","iconSolid":false,"overrides":{"light":{"chart-1":"#3D9BFF","chart-2":"#3FC273","chart-3":"#FF5A1F","chart-4":"#FBC665","chart-5":"#E9E2D6","background":"#ffffff","foreground":"#0a0a0a","card":"#ffffff","card-foreground":"#0a0a0a","popover":"#ffffff","popover-foreground":"#0a0a0a","primary":"#171717","primary-foreground":"#fafafa","secondary":"#f5f5f5","secondary-foreground":"#171717","muted":"#f5f5f5","muted-foreground":"#737373","accent":"#f5f5f5","accent-foreground":"#171717","border":"#e5e5e5","input":"#e5e5e5","ring":"#a1a1a1"},"dark":{}},"parts":{}} -->
