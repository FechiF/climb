import clsx from 'clsx'
import React from 'react'

interface Props {
  className?: string
  loading?: 'lazy' | 'eager'
  priority?: 'auto' | 'high' | 'low'
}

export const Logo = (props: Props) => {
  const { loading: loadingFromProps, priority: priorityFromProps, className } = props

  const loading = loadingFromProps || 'lazy'
  const priority = priorityFromProps || 'low'

  return (
    /* eslint-disable @next/next/no-img-element */
    <img
      alt="Akyat Logo"
      width={193}
      height={39}
      loading={loading}
      fetchPriority={priority}
      decoding="async"
      className={clsx('max-w-[12.063rem] w-full h-[39px]', className)}
      src="/akyat-logo-text.webp?v2"
    />
  )
}

export function AdminIcon(props: Props) {
  const { loading: loadingFromProps, priority: priorityFromProps, className } = props

  const loading = loadingFromProps || 'lazy'
  const priority = priorityFromProps || 'low'
  return (
    /* eslint-disable @next/next/no-img-element */
    <img
      alt="Akyat Logo"
      width={18}
      height={18}
      loading={loading}
      fetchPriority={priority}
      decoding="async"
      className={clsx('max-w-[1.125rem] w-full h-[18px]', className)}
      src="/akyat-logo-orange.webp"
    />
  )
}
