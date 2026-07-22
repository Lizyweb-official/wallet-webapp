import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import Badge from '../components/Badge'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'

export default function RolesPage() {
  const [roles, setRoles] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    adminApi
      .listRoles()
      .then((res) => setRoles(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
  }, [])

  if (error) return <p className="text-red-600">{error}</p>

  return (
    <div>
      <PageHeader title="Roles & Permissions" subtitle="Admin roles are assigned to users from the Users page." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {roles.map((role) => (
          <Card key={role.id}>
            <h3 className="mb-3 text-sm font-bold capitalize text-slate-800">{role.name}</h3>
            <div className="flex flex-wrap gap-1.5">
              {role.permissions.map((perm) => (
                <Badge key={perm.id} color="blue">
                  {perm.name}
                </Badge>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
