import type { NotificationDeepLink } from '@nodus/domain'
import type { NotificationPresentation } from '@nodus/orchestration'

interface NativeNotificationLike { on(name: 'click', listener: () => void): unknown; show(): void }

export function createNativeNotificationDelivery(dependencies: {
  readonly supported: () => boolean
  readonly create: (options: Readonly<{ title: string; body: string; silent: boolean }>) => NativeNotificationLike
  readonly reveal: () => void
  readonly open: (notificationId: string, deepLink: NotificationDeepLink) => void
}): (value: NotificationPresentation) => void {
  return value => {
    if (!dependencies.supported()) throw new Error('Native OS notifications are unavailable')
    const notification = dependencies.create({ title: value.title, body: value.body, silent: value.silent })
    notification.on('click', () => { dependencies.reveal(); dependencies.open(value.notificationId, value.deepLink) })
    notification.show()
  }
}
