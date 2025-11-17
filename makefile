
tcompile:
	cd timbear-contract/src && compact compile --skip-zk timbear.compact dist/

compile:
	cd timbear-contract/src && compact compile timbear.compact dist/