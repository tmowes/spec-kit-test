/**
 * PhotoGrid Component
 *
 * Photo tile view component with selection, actions, and drag-and-drop.
 * Displays photos in a responsive grid layout with reordering capabilities.
 */

import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	DragOverlay,
	type DragStartEvent,
	MouseSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	rectSortingStrategy,
	SortableContext,
	useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Download, GripVertical, Heart, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Photo } from "../lib/models/Photo";
import { cn } from "../lib/utils";

export type PhotoGridProps = {
	photos: Photo[];
	selectedPhotos?: number[];
	onPhotoClick?: (photo: Photo) => void;
	onPhotoSelect?: (photoIds: number[]) => void;
	onPhotoDelete?: (photo: Photo) => void;
	onPhotoDownload?: (photo: Photo) => void;
	onPhotoFavorite?: (photo: Photo) => void;
	onPhotosReorder?: (reorderedPhotos: Photo[]) => void;
	onPhotosDrop?: (photos: Photo[], targetAlbumId?: number) => void;
	loading?: boolean;
	error?: string;
	className?: string;
	selectionMode?: boolean;
	sortable?: boolean;
	albumId?: number;
};

interface SortablePhotoProps {
	photo: Photo;
	isSelected: boolean;
	isHovered: boolean;
	hoveredPhoto: number | null;
	selectedPhotos: number[];
	selectionMode: boolean;
	sortable: boolean;
	onPhotoClick: (photo: Photo) => void;
	onPhotoCheck: (photo: Photo, e: React.MouseEvent) => void;
	onActionClick: (
		photo: Photo,
		action: "delete" | "download" | "favorite",
		e: React.MouseEvent,
	) => void;
	onKeyDown: (photo: Photo, e: React.KeyboardEvent) => void;
	setHoveredPhoto: (id: number | null) => void;
}

function SortablePhoto({
	photo,
	isSelected,
	isHovered,
	selectionMode,
	sortable,
	onPhotoClick,
	onPhotoCheck,
	onActionClick,
	onKeyDown,
	setHoveredPhoto,
}: SortablePhotoProps) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({
		id: String(photo.id),
		disabled: !sortable,
	});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1,
	};

	return (
		<div ref={setNodeRef} style={style} className="relative" {...attributes}>
			<button
				type="button"
				className="group relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg bg-gray-100 text-left"
				onMouseEnter={() => setHoveredPhoto(photo.id)}
				onMouseLeave={() => setHoveredPhoto(null)}
				onClick={() => onPhotoClick(photo)}
				onKeyDown={(e) => onKeyDown(photo, e)}
			>
				{/* Photo Image */}
				<div
					className={cn(
						"h-full w-full bg-center bg-cover transition-transform duration-200",
						isSelected ? "scale-95" : "group-hover:scale-105",
					)}
					style={{
						backgroundImage: `url(${photo.thumbnail_path || photo.file_path})`,
					}}
					role="img"
					aria-label={photo.filename}
				/>

				{/* Drag Handle */}
				{sortable && isHovered && !selectionMode && (
					<div
						className="absolute top-2 left-2 cursor-grab rounded bg-white/80 p-1 text-gray-600 hover:bg-white"
						{...listeners}
					>
						<GripVertical className="h-4 w-4" />
					</div>
				)}

				{/* Overlay */}
				{(isHovered || selectionMode) && (
					<div
						className={cn(
							"absolute inset-0 bg-black/20 transition-opacity",
							isHovered || selectionMode ? "opacity-100" : "opacity-0",
						)}
					/>
				)}

				{/* Selection Checkbox */}
				{(selectionMode || isSelected) && (
					<button
						type="button"
						onClick={(e) => onPhotoCheck(photo, e)}
						className={cn(
							"absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors",
							sortable && isHovered ? "top-2 right-2" : "top-2 left-2",
							isSelected
								? "border-blue-500 bg-blue-500 text-white"
								: "border-white bg-white/80 text-gray-600 hover:bg-white",
						)}
					>
						{isSelected && <Check className="h-3 w-3" />}
					</button>
				)}

				{/* Action Buttons */}
				{isHovered && !selectionMode && (
					<div className="absolute top-2 right-2 flex space-x-1">
						<button
							type="button"
							onClick={(e) => onActionClick(photo, "favorite", e)}
							className="rounded-full bg-white/80 p-1 text-gray-600 transition-colors hover:bg-white hover:text-red-500"
							title="Add to favorites"
						>
							<Heart className="h-4 w-4" />
						</button>
						<button
							type="button"
							onClick={(e) => onActionClick(photo, "download", e)}
							className="rounded-full bg-white/80 p-1 text-gray-600 transition-colors hover:bg-white hover:text-blue-500"
							title="Download photo"
						>
							<Download className="h-4 w-4" />
						</button>
						<button
							type="button"
							onClick={(e) => onActionClick(photo, "delete", e)}
							className="rounded-full bg-white/80 p-1 text-gray-600 transition-colors hover:bg-white hover:text-red-500"
							title="Delete photo"
						>
							<Trash2 className="h-4 w-4" />
						</button>
					</div>
				)}

				{/* Photo Info Overlay */}
				{isHovered && !selectionMode && (
					<div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/60 to-transparent p-3">
						<h4 className="truncate font-medium text-sm text-white">
							{photo.filename}
						</h4>
						{photo.taken_at && (
							<p className="text-white/80 text-xs">
								{new Date(photo.taken_at).toLocaleDateString()}
							</p>
						)}
					</div>
				)}

				{/* Selected Badge */}
				{isSelected && (
					<div className="absolute right-2 bottom-2">
						<div className="rounded-full bg-blue-500 px-2 py-1 font-medium text-white text-xs">
							Selected
						</div>
					</div>
				)}
			</button>
		</div>
	);
}

export function PhotoGrid({
	photos,
	selectedPhotos = [],
	onPhotoClick,
	onPhotoSelect,
	onPhotoDelete,
	onPhotoDownload,
	onPhotoFavorite,
	onPhotosReorder,
	onPhotosDrop,
	loading = false,
	error,
	className,
	selectionMode = false,
	sortable = false,
	albumId,
}: PhotoGridProps) {
	const [hoveredPhoto, setHoveredPhoto] = useState<number | null>(null);
	const [activeId, setActiveId] = useState<string | null>(null);
	const [draggedPhoto, setDraggedPhoto] = useState<Photo | null>(null);

	const sensors = useSensors(
		useSensor(MouseSensor, {
			activationConstraint: {
				distance: 8,
			},
		}),
		useSensor(TouchSensor, {
			activationConstraint: {
				delay: 200,
				tolerance: 5,
			},
		}),
	);

	const handlePhotoClick = (photo: Photo) => {
		if (selectionMode) {
			const isSelected = selectedPhotos.includes(photo.id);
			const newSelection = isSelected
				? selectedPhotos.filter((id) => id !== photo.id)
				: [...selectedPhotos, photo.id];
			onPhotoSelect?.(newSelection);
		} else {
			onPhotoClick?.(photo);
		}
	};

	const handleDragStart = (event: DragStartEvent) => {
		const { active } = event;
		setActiveId(String(active.id));
		const draggedItem = photos.find((photo) => String(photo.id) === active.id);
		setDraggedPhoto(draggedItem || null);
	};

	const handleDragEnd = (event: DragEndEvent) => {
		const { active, over } = event;

		if (over && active.id !== over.id && sortable && onPhotosReorder) {
			const oldIndex = photos.findIndex(
				(photo) => String(photo.id) === active.id,
			);
			const newIndex = photos.findIndex(
				(photo) => String(photo.id) === over.id,
			);

			if (oldIndex !== -1 && newIndex !== -1) {
				const reorderedPhotos = arrayMove(photos, oldIndex, newIndex);
				onPhotosReorder(reorderedPhotos);
			}
		}

		// Handle dropping on album (if implemented)
		if (over && onPhotosDrop && String(active.id) !== String(over.id)) {
			const droppedPhoto = photos.find(
				(photo) => String(photo.id) === active.id,
			);
			if (droppedPhoto) {
				onPhotosDrop([droppedPhoto], albumId);
			}
		}

		setActiveId(null);
		setDraggedPhoto(null);
	};

	const handlePhotoCheck = (photo: Photo, e: React.MouseEvent) => {
		e.stopPropagation();
		const isSelected = selectedPhotos.includes(photo.id);
		const newSelection = isSelected
			? selectedPhotos.filter((id) => id !== photo.id)
			: [...selectedPhotos, photo.id];
		onPhotoSelect?.(newSelection);
	};

	const handleActionClick = (
		photo: Photo,
		action: "delete" | "download" | "favorite",
		e: React.MouseEvent,
	) => {
		e.stopPropagation();
		if (action === "delete") {
			onPhotoDelete?.(photo);
		} else if (action === "download") {
			onPhotoDownload?.(photo);
		} else if (action === "favorite") {
			onPhotoFavorite?.(photo);
		}
	};

	const handleKeyDown = (photo: Photo, e: React.KeyboardEvent) => {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			handlePhotoClick(photo);
		}
	};

	if (error) {
		return (
			<div className={cn("rounded-lg bg-red-50 p-6 text-center", className)}>
				<p className="text-red-600">{error}</p>
			</div>
		);
	}

	if (loading) {
		return (
			<div
				className={cn(
					"grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
					className,
				)}
			>
				{Array.from({ length: 15 }).map((_, index) => (
					<div
						// biome-ignore lint/suspicious/noArrayIndexKey: skeleton items don't have stable IDs
						key={`photo-skeleton-${index}`}
						className="aspect-square animate-pulse rounded-lg bg-gray-200"
					/>
				))}
			</div>
		);
	}

	if (photos.length === 0) {
		return (
			<div className={cn("rounded-lg bg-gray-50 p-12 text-center", className)}>
				<div className="mx-auto max-w-sm">
					<div className="mb-4 flex justify-center">
						<div className="rounded-full bg-gray-200 p-4">
							<svg
								className="h-8 w-8 text-gray-400"
								fill="none"
								viewBox="0 0 24 24"
								stroke="currentColor"
								role="img"
								aria-label="No photos"
							>
								<title>No photos illustration</title>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2}
									d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
								/>
							</svg>
						</div>
					</div>
					<h3 className="mb-2 font-semibold text-gray-900 text-lg">
						No photos
					</h3>
					<p className="text-gray-600">
						No photos found in this album. Upload some photos to get started.
					</p>
				</div>
			</div>
		);
	}

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={closestCenter}
			onDragStart={handleDragStart}
			onDragEnd={handleDragEnd}
		>
			<SortableContext
				items={photos.map((photo) => String(photo.id))}
				strategy={rectSortingStrategy}
			>
				<div
					className={cn(
						"grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
						className,
					)}
				>
					{photos.map((photo) => {
						const isSelected = selectedPhotos.includes(photo.id);
						const isHovered = hoveredPhoto === photo.id;

						return (
							<SortablePhoto
								key={photo.id}
								photo={photo}
								isSelected={isSelected}
								isHovered={isHovered}
								hoveredPhoto={hoveredPhoto}
								selectedPhotos={selectedPhotos}
								selectionMode={selectionMode}
								sortable={sortable}
								onPhotoClick={handlePhotoClick}
								onPhotoCheck={handlePhotoCheck}
								onActionClick={handleActionClick}
								onKeyDown={handleKeyDown}
								setHoveredPhoto={setHoveredPhoto}
							/>
						);
					})}
				</div>
			</SortableContext>

			<DragOverlay>
				{activeId && draggedPhoto ? (
					<div className="aspect-square w-20 rotate-6 scale-105 overflow-hidden rounded-lg bg-gray-100 opacity-80 shadow-lg">
						<div
							className="h-full w-full bg-center bg-cover"
							style={{
								backgroundImage: `url(${draggedPhoto.thumbnail_path || draggedPhoto.file_path})`,
							}}
							role="img"
							aria-label={draggedPhoto.filename}
						/>
					</div>
				) : null}
			</DragOverlay>
		</DndContext>
	);
}
