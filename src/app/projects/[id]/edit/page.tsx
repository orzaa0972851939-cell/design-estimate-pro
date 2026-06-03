'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { getProject } from '@/lib/utils'
import { Project } from '@/types'
import { ProjectForm } from '@/components/projects/ProjectForm'
import { useT } from '@/lib/i18n'

export default function EditProject() {
  const { id } = useParams<{ id: string }>()
  const tc = useT('common')
  const [project, setProject] = useState<Project | null>(null)

  useEffect(() => {
    const p = getProject(id)
    if (p) setProject(p)
  }, [id])

  if (!project) return <div className="p-8 text-[var(--text-muted)]">{tc('loading')}</div>
  return <ProjectForm project={project} />
}
