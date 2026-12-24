# Courseflow: components

All are built on Base UI (`@base-ui/react`) and styled only with theme tokens.
Import from `app/components/ui/<name>.tsx`. Only the ones the app uses are in the repo (see GUI.md); the rest of this catalog describes what the theme defines, to build from when one is needed.

## accordion

Stacked disclosure sections (FAQ, settings groups).

Exports: `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`

## alert

Inline message with icon: info, success, warning, destructive, neutral.

Exports: `Alert`, `AlertTitle`, `AlertDescription`

## alert-dialog

Blocking confirmation for destructive or irreversible actions.

Exports: `AlertDialog`, `AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogFooter`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogClose`

## avatar

User image with initials fallback; AvatarGroup stacks them.

Exports: `Avatar`, `AvatarImage`, `AvatarFallback`, `AvatarGroup`

## badge

Small status label. Variants: default (brand), secondary, outline, success, warning, destructive, info.

Exports: `Badge`

## breadcrumb

Location trail for nested pages.

Exports: `Breadcrumb`, `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbPage`, `BreadcrumbSeparator`, `BreadcrumbEllipsis`

## button

Actions. Variants: primary, secondary, outline, ghost, brand, destructive, link. Sizes sm, md, lg, icon. buttonClass() styles links as buttons.

Exports: `buttonClass`, `Button`

## card

Grouped content on the card surface. Header, title, description, action, content, footer.

Exports: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter`

## checkbox

Boolean or indeterminate choice.

Exports: `Checkbox`

## checkbox-group

A set of related checkboxes with shared state.

Exports: `CheckboxGroup`

## collapsible

Show and hide one region.

Exports: `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent`

## combobox

Searchable select for long option lists.

Exports: `Combobox`, `ComboboxCollection`, `ComboboxLabel`, `ComboboxInput`, `ComboboxContent`, `ComboboxList`, `ComboboxEmpty`, `ComboboxItem`, `ComboboxGroup`, `ComboboxGroupLabel`, `ComboboxSeparator`

## context-menu

Right-click menu for objects (rows, files, canvas items).

Exports: `ContextMenu`, `ContextMenuSubmenu`, `ContextMenuTrigger`, `ContextMenuContent`, `ContextMenuSubmenuContent`, `ContextMenuItem`, `ContextMenuShortcut`, `ContextMenuSeparator`, `ContextMenuGroup`, `ContextMenuGroupLabel`, `ContextMenuCheckboxItem`, `ContextMenuRadioGroup`, `ContextMenuRadioItem`, `ContextMenuSubmenuTrigger`

## dialog

Modal for focused tasks and forms.

Exports: `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`, `DialogClose`

## field

Label, control, description and error wired together. Wrap every form control in one.

Exports: `Field`, `FieldLabel`, `FieldDescription`, `FieldError`

## fieldset

Group of related fields with a legend.

Exports: `Fieldset`, `FieldsetLegend`

## input

Single-line text entry.

Exports: `Input`

## kbd

Keyboard key cap for shortcuts.

Exports: `Kbd`

## listbox

Always-visible list of options, single or multiple (Shift-click ranges). Not submitted with forms: use Select there.

Exports: `Listbox`, `ListboxLabel`, `ListboxList`, `ListboxItem`, `ListboxGroup`, `ListboxGroupLabel`

## menu

Action menu from a trigger: items, shortcuts, checkbox and radio items, submenus.

Exports: `Menu`, `MenuSubmenu`, `MenuTrigger`, `MenuContent`, `MenuSubmenuContent`, `MenuItem`, `MenuShortcut`, `MenuSeparator`, `MenuGroup`, `MenuGroupLabel`, `MenuCheckboxItem`, `MenuRadioGroup`, `MenuRadioItem`, `MenuSubmenuTrigger`

## meter

A measured value within a known range (storage, quota).

Exports: `Meter`

## number-field

Numeric entry with stepper buttons and optional scrubbing.

Exports: `NumberField`

## pagination

Page navigation for long lists and tables.

Exports: `Pagination`, `PaginationContent`, `PaginationItem`, `PaginationLink`, `PaginationPrevious`, `PaginationNext`, `PaginationEllipsis`

## password-field

Password input with a show/hide toggle; works inside Field.

Exports: `PasswordField`

## popover

Floating panel anchored to a trigger for small, non-blocking tasks.

Exports: `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverHeader`, `PopoverTitle`, `PopoverDescription`, `PopoverClose`

## preview-card

Hover card that previews a link target.

Exports: `PreviewCard`, `PreviewCardTrigger`, `PreviewCardContent`

## progress

Task progress, determinate or indeterminate.

Exports: `Progress`

## radio-group

One choice from a short visible list.

Exports: `RadioGroup`, `RadioGroupItem`

## scroll-area

Scrollable region with themed, unobtrusive scrollbars.

Exports: `ScrollArea`, `ScrollBar`

## select

One choice from a list in a popup. Wrap in SelectFilterProvider and pass SelectFilter + SelectEmpty as SelectContent header to search long lists.

Exports: `Select`, `SelectFilterProvider`, `SelectLabel`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectGroupLabel`, `SelectSeparator`, `SelectFilter`, `SelectEmpty`

## separator

Hairline divider, horizontal or vertical.

Exports: `Separator`

## skeleton

Loading placeholder in the shape of the content.

Exports: `Skeleton`

## slider

Pick a value or range by dragging.

Exports: `Slider`, `SliderLabel`, `SliderValue`

## spinner

Indeterminate loading indicator.

Exports: `Spinner`

## switch

Instant on/off setting.

Exports: `Switch`

## table

Tabular data with header, body, footer and caption.

Exports: `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`

## tabs

Switch between views in place. TabsList variant segmented or underline.

Exports: `Tabs`, `TabsList`, `TabsTab`, `TabsPanel`

## textarea

Multi-line text entry that grows with content.

Exports: `Textarea`

## toast

Transient notifications. ToastProvider at the root, Toaster to render, useToast() to add.

Exports: `ToastProvider`, `useToast`, `Toaster`

## toggle

A pressed / unpressed button (bold, pin, favorite).

Exports: `Toggle`

## toggle-group

A set of toggles, single or multiple selection.

Exports: `ToggleGroup`, `ToggleGroupItem`

## toolbar

A row of related controls with roving keyboard focus.

Exports: `Toolbar`, `ToolbarButton`, `ToolbarGroup`, `ToolbarSeparator`, `ToolbarLink`, `ToolbarInput`

## tooltip

Short label on hover or focus. Never put essential information only in a tooltip.

Exports: `TooltipProvider`, `Tooltip`, `TooltipTrigger`, `TooltipContent`
