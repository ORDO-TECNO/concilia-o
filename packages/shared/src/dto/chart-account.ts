import { ChartAccountNature } from '../enums';

export interface ChartAccountDTO {
  id: string;
  companyId: string;
  parentId: string | null;
  code: string | null;
  name: string;
  nature: ChartAccountNature | null;
  isActive: boolean;
}

export interface ChartAccountNode extends ChartAccountDTO {
  children: ChartAccountNode[];
}
